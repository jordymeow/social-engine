<?php

require_once( SCLEGN_PATH . '/vendor/autoload.php' );

class Meow_SCLEGN_Services_Instagram
{
  public function __construct() {
    add_action( 'plugins_loaded', array( $this, 'plugins_loaded' ), 10 );
  }

  public function plugins_loaded() {
    add_filter( 'sclegn_modules', function( $modules ) {
      if ( !in_array( 'instagram', $modules ) ) {
        $modules[] = [ 
          'type' => 'instagram', 
          'instance' => $this
        ];
      }
      return $modules;
    }, 10, 1 );
  }

  private function create_connection( $settings ) {
    // App Key === API Key === Consumer API Key === Consumer Key === Customer Key === oauth_consumer_key
    // App Key Secret === API Secret Key === Consumer Secret === Consumer Key === Customer Key === oauth_consumer_secret

    if ( empty( $settings['app_id'] ) ) {
      throw new Exception("Instagram: The App ID is missing.");
    }
    if ( empty( $settings['app_secret'] ) ) {
      throw new Exception("Instagram: The App Secret is missing.");
    }

    $token = null;
    if ( isset( $settings['long_lived_token'] ) ) {
      $token = $settings['long_lived_token'];
    }
    else if ( isset( $settings['short_lived_token'] ) ) {
      $token = $settings['short_lived_token'];
    }
    if (!$token) {
      throw new Exception("Instagram: There is no token set up.");
    }

    $connection = new Facebook\Facebook([
      'app_id' => $settings['app_id'],
      'app_secret' => $settings['app_secret'],
      'default_access_token' => $token, // I hope this doesn't create any issue
      'default_graph_version' => 'v2.10'
    ]);

    return $connection;
  }

  // @see: https://developers.facebook.com/docs/instagram-api/guides/content-publishing
  public function post( $social_post, $settings ) {
    $connection = $this->create_connection( $settings );

    if ( !isset( $social_post['thumbnail_paths'] ) || count( $social_post['thumbnail_paths'] ) === 0 ) {
      throw new Exception( 'Instagram: Need a thumbnail to post to Instagram.' );
    }

    foreach ( $social_post['thumbnail_paths'] as $thumbnail_path ) {
      $ext = pathinfo( $thumbnail_path, PATHINFO_EXTENSION );
      if ( $ext !== 'jpeg' && $ext !== 'jpg' ) {
        throw new Exception( 'Instagram: The thumbnail\'s format must be JPEG. The current format is ' . $ext . '.' );
      }
    }

    // Upload a photo/photos and create an IG Container beforehand.
    if ( count( $social_post['thumbnail_urls'] ) === 1 ) {
      $container_id = $this->upload( $social_post['account_id'], $social_post['thumbnail_urls'][0], $social_post['post_content'], $connection );
    }  else {
      $container_id =$this->uploadAsCarousel( $social_post['account_id'], $social_post['thumbnail_urls'], $social_post['post_content'], $connection );
    }

    try {
      // @see: https://developers.facebook.com/docs/instagram-api/reference/ig-user/media_publish#creating
      $res = $connection->post( "/{$social_post['account_id']}/media_publish?creation_id={$container_id}" );
    }
    catch ( \Facebook\Exceptions\FacebookResponseException $e ) {
      throw new Exception( $e->getMessage(), $e->getHttpStatusCode() );
    }
    catch ( Exception $e ) {
      throw new Exception( $e->getMessage() );
    }
    $post_date = new DateTime();
    return [
      'posted_id' => $res->getDecodedBody()['id'],
      'post_date' => get_date_from_gmt( $post_date->format( 'Y-m-d H:i:s' ), 'Y-m-d H:i:s' ),
    ];
  }

  // Check and crop image if needed to meet Instagram's aspect ratio requirements
  private function validate_and_crop_image( $image_url ) {
    // First try to get attachment ID from URL (if it's a WordPress media file)
    $attachment_id = attachment_url_to_postid( $image_url );
    
    if ( $attachment_id ) {
      // It's a WordPress media file - use WordPress metadata
      return $this->process_wordpress_attachment( $attachment_id, $image_url );
    } else {
      // External URL - download and process manually
      return $this->process_external_image( $image_url );
    }
  }

  // Process WordPress attachment using metadata
  private function process_wordpress_attachment( $attachment_id, $image_url ) {
    // Get attachment metadata
    $metadata = wp_get_attachment_metadata( $attachment_id );
    if ( !$metadata || !isset( $metadata['width'] ) || !isset( $metadata['height'] ) ) {
      throw new Exception( "Instagram: Could not get image metadata for attachment ID: " . $attachment_id );
    }

    $width = $metadata['width'];
    $height = $metadata['height'];
    $current_ratio = $width / $height;

    // Check mime type
    $mime_type = get_post_mime_type( $attachment_id );
    if ( $mime_type !== 'image/jpeg' ) {
      throw new Exception( "Instagram: Image must be JPEG format. Current format: " . $mime_type );
    }

    // Instagram's allowed aspect ratios: 4:5 (0.8) to 1.91:1
    $min_ratio = 4/5; // 0.8
    $max_ratio = 1.91;

    // If ratio is within bounds, return original URL
    if ( $current_ratio >= $min_ratio && $current_ratio <= $max_ratio ) {
      return $image_url;
    }

    // Need to crop - use WordPress image editor
    return $this->crop_wordpress_attachment( $attachment_id, $width, $height, $current_ratio, $min_ratio, $max_ratio );
  }

  // Crop WordPress attachment and return new URL
  private function crop_wordpress_attachment( $attachment_id, $width, $height, $current_ratio, $min_ratio, $max_ratio ) {
    // Get the original file path
    $original_file = get_attached_file( $attachment_id );
    if ( !$original_file || !file_exists( $original_file ) ) {
      throw new Exception( "Instagram: Could not find original attachment file for ID: " . $attachment_id );
    }

    // Get WordPress image editor
    $image_editor = wp_get_image_editor( $original_file );
    if ( is_wp_error( $image_editor ) ) {
      throw new Exception( "Instagram: Could not initialize image editor: " . $image_editor->get_error_message() );
    }

    // Calculate crop dimensions
    if ( $current_ratio < $min_ratio ) {
      // Image is too tall - crop to 4:5 ratio (keep width, reduce height)
      $new_height = intval( $width / $min_ratio );
      $crop_x = 0;
      $crop_y = intval( ( $height - $new_height ) / 2 ); // Center crop
      $crop_width = $width;
      $crop_height = $new_height;
    } else {
      // Image is too wide - crop to 1.91:1 ratio (keep height, reduce width)  
      $new_width = intval( $height * $max_ratio );
      $crop_x = intval( ( $width - $new_width ) / 2 ); // Center crop
      $crop_y = 0;
      $crop_width = $new_width;
      $crop_height = $height;
    }

    // Perform the crop
    $crop_result = $image_editor->crop( $crop_x, $crop_y, $crop_width, $crop_height );
    if ( is_wp_error( $crop_result ) ) {
      throw new Exception( "Instagram: Could not crop image: " . $crop_result->get_error_message() );
    }

    // Generate filename for cropped version
    $path_info = pathinfo( $original_file );
    $cropped_filename = $path_info['filename'] . '_instagram_cropped_' . time() . '.jpg';
    $upload_dir = wp_upload_dir();
    $cropped_file_path = $upload_dir['path'] . '/' . $cropped_filename;
    $cropped_file_url = $upload_dir['url'] . '/' . $cropped_filename;

    // Save the cropped image
    $save_result = $image_editor->save( $cropped_file_path, 'image/jpeg' );
    if ( is_wp_error( $save_result ) ) {
      throw new Exception( "Instagram: Could not save cropped image: " . $save_result->get_error_message() );
    }

    return $cropped_file_url;
  }

  // Process external image URL (fallback for non-WordPress images)
  private function process_external_image( $image_url ) {
    // Use WordPress functions to download and get image info
    if ( !function_exists( 'wp_remote_get' ) ) {
      throw new Exception( "Instagram: WordPress functions not available." );
    }

    // Download image temporarily using WordPress HTTP API
    $response = wp_remote_get( $image_url, array(
      'timeout' => 30,
      'user-agent' => 'WordPress/' . get_bloginfo( 'version' ) . '; ' . get_bloginfo( 'url' )
    ) );

    if ( is_wp_error( $response ) ) {
      throw new Exception( "Instagram: Could not download image from URL: " . $image_url . " - " . $response->get_error_message() );
    }

    $image_data = wp_remote_retrieve_body( $response );
    if ( empty( $image_data ) ) {
      throw new Exception( "Instagram: Downloaded image is empty from URL: " . $image_url );
    }

    // Get image info from the downloaded data
    $image_info = getimagesizefromstring( $image_data );
    if ( !$image_info ) {
      throw new Exception( "Instagram: Could not get image information from downloaded data: " . $image_url );
    }

    $width = $image_info[0];
    $height = $image_info[1];
    $mime_type = $image_info['mime'];
    $current_ratio = $width / $height;

    // Check if it's a JPEG
    if ( $mime_type !== 'image/jpeg' ) {
      throw new Exception( "Instagram: Image must be JPEG format. Current format: " . $mime_type );
    }

    // Instagram's allowed aspect ratios: 4:5 (0.8) to 1.91:1
    $min_ratio = 4/5; // 0.8
    $max_ratio = 1.91;

    // If ratio is within bounds, return original URL
    if ( $current_ratio >= $min_ratio && $current_ratio <= $max_ratio ) {
      return $image_url;
    }

    // If image needs cropping, let's actually crop it using WordPress image functions
    return $this->crop_external_image( $image_data, $width, $height, $current_ratio, $min_ratio, $max_ratio );
  }

  // Crop external image and return new URL
  private function crop_external_image( $image_data, $width, $height, $current_ratio, $min_ratio, $max_ratio ) {
    // Create a temporary file
    // wp_tempnam() is only loaded in the admin, and posts are published from WP-Cron.
    if ( !function_exists( 'wp_tempnam' ) ) {
      require_once ABSPATH . 'wp-admin/includes/file.php';
    }
    $temp_file = wp_tempnam( 'instagram_crop_external_' );
    if ( !$temp_file ) {
      throw new Exception( "Instagram: Could not create temporary file for external image processing." );
    }

    // Write image data to temp file
    file_put_contents( $temp_file, $image_data );

    try {
      // Get WordPress image editor
      $image_editor = wp_get_image_editor( $temp_file );
      if ( is_wp_error( $image_editor ) ) {
        throw new Exception( "Instagram: Could not initialize image editor: " . $image_editor->get_error_message() );
      }

      // Calculate crop dimensions
      if ( $current_ratio < $min_ratio ) {
        // Image is too tall - crop to 4:5 ratio (keep width, reduce height)
        $new_height = intval( $width / $min_ratio );
        $crop_x = 0;
        $crop_y = intval( ( $height - $new_height ) / 2 ); // Center crop
        $crop_width = $width;
        $crop_height = $new_height;
      } else {
        // Image is too wide - crop to 1.91:1 ratio (keep height, reduce width)  
        $new_width = intval( $height * $max_ratio );
        $crop_x = intval( ( $width - $new_width ) / 2 ); // Center crop
        $crop_y = 0;
        $crop_width = $new_width;
        $crop_height = $height;
      }

      // Perform the crop
      $crop_result = $image_editor->crop( $crop_x, $crop_y, $crop_width, $crop_height );
      if ( is_wp_error( $crop_result ) ) {
        throw new Exception( "Instagram: Could not crop external image: " . $crop_result->get_error_message() );
      }

      // Generate filename for cropped version
      $upload_dir = wp_upload_dir();
      $filename = 'instagram_external_cropped_' . time() . '_' . wp_generate_password( 8, false ) . '.jpg';
      $cropped_file_path = $upload_dir['path'] . '/' . $filename;
      $cropped_file_url = $upload_dir['url'] . '/' . $filename;

      // Save the cropped image
      $save_result = $image_editor->save( $cropped_file_path, 'image/jpeg' );
      if ( is_wp_error( $save_result ) ) {
        throw new Exception( "Instagram: Could not save cropped external image: " . $save_result->get_error_message() );
      }

      // Clean up temporary file
      @unlink( $temp_file );

      return $cropped_file_url;

    } catch ( Exception $e ) {
      // Clean up temporary file on error
      @unlink( $temp_file );
      throw $e;
    }
  }

  // @see: https://developers.facebook.com/docs/instagram-api/reference/ig-user/media#creating
  public function upload( $account_id, $media, $caption, $connection ) {
    // Validate and potentially crop the image before uploading
    $validated_media = $this->validate_and_crop_image( $media );
    
    try {
      $params = [
        'image_url' => $validated_media,
        'caption' => $caption
      ];
      $res = $connection->post( "/{$account_id}/media", $params );
      $body = $res->getDecodedBody();

      return $body['id'];
    }
    catch ( \Facebook\Exceptions\FacebookResponseException $e ) {
      $error_message = $e->getMessage();
      $error_code = $e->getHttpStatusCode();
      
      // Provide more helpful error messages for common issues
      if ( strpos( $error_message, 'Only photo or video can be accepted' ) !== false ) {
        throw new Exception( "Instagram: Image format or dimensions invalid. Ensure image is JPEG with aspect ratio between 4:5 and 1.91:1, max 8MB. Original error: " . $error_message, $error_code );
      }
      
      throw new Exception( "Instagram API Error: " . $error_message, $error_code );
    }
    catch ( Exception $e ) {
      throw new Exception( "Instagram: " . $e->getMessage(), $e->getCode() );
    }
  }

  // @see: https://developers.facebook.com/docs/instagram-api/guides/content-publishing#carousel-posts
  public function uploadAsCarousel( $account_id, $medias, $caption, $connection ) {
    try {
      $container_ids = [];
      foreach ( $medias as $media ) {
        // Validate each image in the carousel
        $validated_media = $this->validate_and_crop_image( $media );
        
        $params = [
          'image_url' => $validated_media,
          'is_carousel_item' => true
        ];
        $res = $connection->post( "/{$account_id}/media", $params );
        $container_ids[] = $res->getDecodedBody()['id'];
      }
      $params = [
        'caption' => $caption,
        'media_type' => 'CAROUSEL',
        'children' => implode( ',', $container_ids )
      ];
      $res = $connection->post( "/{$account_id}/media", $params );
      return $res->getDecodedBody()['id'];
    }
    catch ( \Facebook\Exceptions\FacebookResponseException $e ) {
      throw new Exception( $e->getMessage(), $e->getHttpStatusCode() );
    }
    catch ( Exception $e ) {
      throw new Exception( $e->getMessage() );
    }
  }

  public function stats( $posted_id, $settings, $account_id ) {
    throw new Exception( "Not supported yet." );
    // // Look for TokenID for this page
    // $page_access_token = null;
    // foreach ( $settings['accounts'] as $account ) {
    //   if ( $account_id === $account['id'] ) {
    //     $page_access_token = $account['access_token'];
    //     break;
    //   }
    // }

    // if ( empty( $page_access_token ) ) {
    //   throw new Exception( 'The Page Access Token could not be found in the Accounts.' );
    // }

    // $connection = $this->create_connection( $settings );
    // try {
    //   $response = $connection->get(
    //     '/' . $posted_id . '/likes?summary=total_count',
    //     $page_access_token
    //   );
    // } catch( FacebookResponseException $e ) {
    //   throw new Exception( $e->getMessage(), $e->getHttpStatusCode() );
    // } catch( FacebookSDKException $e ) {
    //   throw new Exception( $e->getMessage(), $e->getHttpStatusCode() );
    // }
    // return $response->getDecodedBody();
  }

}