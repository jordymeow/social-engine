<?php

require_once( SCLEGN_PATH . '/vendor/autoload.php' );
use Abraham\TwitterOAuth\TwitterOAuth;
class Meow_SCLEGN_Services_Twitter
{
  private $core;

  public function __construct( $core ) {
    add_action( 'plugins_loaded', array( $this, 'plugins_loaded' ), 10 );

    $this->core = $core;
  }

  public function plugins_loaded() {

    add_filter( 'sclegn_modules', function( $modules ) {
      if ( !in_array( 'twitter', $modules ) ) {
        $modules[] = [ 
          'type' => 'twitter', 
          'instance' => $this
        ];
      }
      return $modules;
    }, 10, 1 );

    add_filter( 'sclegn_accounts', function( $accounts ) {
      $options = get_option( Meow_SCLEGN_Core::get_plugin_option_name(), null );
      $services = $options['services'] ?? [];
      foreach ( $services as &$service ) {
        if ( $service['type'] === 'twitter' ) {
          $accounts[] = [ 
            'type' => 'twitter',
            'name' => $service['name'],
            'serviceId' => $service['id'],
            'accountId' => $service['id'],
            'instance' => $this
          ];
        }
      }
      return $accounts;
    }, 10, 1 );
  }

  private function create_connection( $settings ) {

    // App Key === API Key === Consumer API Key === Consumer Key === Customer Key === oauth_consumer_key
    // App Key Secret === API Secret Key === Consumer Secret === Consumer Key === Customer Key === oauth_consumer_secret

    if ( empty( $settings['api_key'] ) ) {
      throw new Exception("Twitter/X: The API Key is missing.");
    }
    if ( empty( $settings['api_secret_key'] ) ) {
      throw new Exception("Twitter/X: The API Secret Key is missing.");
    }
    if ( empty( $settings['access_token'] ) ) {
      throw new Exception("Twitter/X: The access token is missing.");
    }
    if ( empty( $settings['access_token_secret'] ) ) {
      throw new Exception("Twitter/X: The access token secret is missing.");
    }
    $connection = new TwitterOAuth( $settings['api_key'], $settings['api_secret_key'], 
      $settings['access_token'], $settings['access_token_secret'] );
    return $connection;
  }

  private function handle_errors( $connection, $statuses, $step = 'post' ) {
    // API returns 201 (CREATED) when the tweet is posted
    $http_code = $connection->getLastHttpCode();
    $success = $http_code === 201 || $http_code === 200; // (201 = created)
    if ( !$success ) {
      $this->core->log( "Twitter API returned: " . $http_code );
      $this->core->log( "Twitter API response: " . json_encode( $statuses ) );

      // Always keep X's own words and the HTTP code: "Unknown error" hid a dead account for four
      // months (Offbeat Japan, 2026). v2 errors carry title/detail, v1.1 errors an errors[] list.
      $details = [];
      if ( is_object( $statuses ) ) {
        foreach ( [ 'reason', 'title', 'detail' ] as $key ) {
          if ( !empty( $statuses->$key ) && is_string( $statuses->$key ) ) {
            $details[] = $statuses->$key;
          }
        }
        if ( !empty( $statuses->errors ) && is_array( $statuses->errors ) ) {
          foreach ( $statuses->errors as $error ) {
            if ( !empty( $error->message ) ) {
              $details[] = $error->message . ( !empty( $error->code ) ? ' [' . $error->code . ']' : '' );
            }
          }
        }
      }
      $known = [
        0 => 'No answer from X (network or timeout)',
        401 => 'Unauthorized: the keys or tokens are invalid or were regenerated',
        402 => 'Payment Required: the X developer account has no access or credits for this',
        403 => 'Forbidden: the app is not allowed to do this (check Read and Write permission)',
        404 => 'Not Found',
        429 => 'Too Many Requests: the X API limit for this plan is reached',
      ];
      $steps = [ 'upload' => 'image upload', 'metadata' => 'image alt text', 'post' => 'post', 'stats' => 'statistics' ];
      $message = 'X (' . ( $steps[ $step ] ?? $step ) . ') failed with HTTP ' . $http_code;
      if ( isset( $known[ $http_code ] ) ) {
        $message .= ' (' . $known[ $http_code ] . ')';
      }
      $details = array_unique( $details );
      if ( $details ) {
        $message .= ': ' . implode( ' / ', $details );
      }
      $this->core->log( $message );
      throw new Exception( $message );
    }
  }

  public function post( $social_post, $settings )
  {
    
    $media_ids = [];
    if ( isset( $social_post['thumbnail_paths'] ) && count( $social_post['thumbnail_paths'] ) > 0 ) {
      foreach ( $social_post['thumbnail_paths'] as $index =>$thumbnail_path ) {
        $media = $this->upload( $thumbnail_path, $settings );
        $media_ids[] = $media->media_id_string;

        $attachement_id = $social_post['thumbnail_ids'][ $index ] ?? null;
        if( $attachement_id ) {
          $alt_text = get_post_meta( $attachement_id, '_wp_attachment_image_alt', true );
          if( $alt_text && strlen( $alt_text ) < 1000 ) {
            $this->metadata( $media->media_id_string, $alt_text, $settings );
          }
        }
      }
    }


    $parameters = [
      'text' => $social_post['post_content'],
    ];

    if( $media_ids !== [] ) {
      $parameters['media']['media_ids']= $media_ids;
    }


    $connection = $this->create_connection($settings);
    $connection->setApiVersion( '2' );
    $twitter_res = $connection->post( 'tweets', $parameters, true );
    $this->handle_errors( $connection, $twitter_res );

    // X API v2 (POST /2/tweets) returns { data: { id, text } } - there is no
    // id_str and no created_at. Read data->id, with a fallback for safety.
    $data = isset( $twitter_res->data ) ? $twitter_res->data : $twitter_res;
    $posted_id = $data->id ?? ( $twitter_res->id_str ?? null );

    return [
      'posted_id' => $posted_id,
      'posted_url' => self::posted_url( $posted_id ),
      // The tweet is created right now; use the current time. Never rely on a
      // platform timestamp here: a value resolving to the future would flip the
      // social post back to 'future' status and get it re-published (duplicate).
      'post_date' => current_time( 'Y-m-d H:i:s' ),
    ];
  }

  public function upload( $media, $settings ) {
    $connection = $this->create_connection( $settings );
    $twitter_res = $connection->upload( 'media/upload', [ 'media' => $media ] );
    $this->handle_errors( $connection, $twitter_res, 'upload' );
    return $twitter_res;
  }

  public function metadata( $media_id, $alt_text, $settings ) {
    $connection = $this->create_connection( $settings );

    $parameters = [
      'media_id' => $media_id,
      'alt_text' => [ 'text' => $alt_text ],
    ];

    $twitter_res = $connection->post( 'media/metadata/create', $parameters, true );
    $this->handle_errors( $connection, $twitter_res, 'metadata' );
    return $twitter_res;
  }

  public function request_service( $settings, $action, $params ) {
    if ( $action === "test" ) {
      $connection = $this->create_connection( $settings );
      $content = $connection->get("account/verify_credentials");
      if ( $content && !empty( $content->errors ) ) {
        throw new Exception( $content->errors[0]->message, $content->errors[0]->code );
      }
      // verify_credentials only proves the keys can READ. Posting also needs the app's
      // "Read and Write" permission, which X reports in the x-access-level header.
      $access = $connection->getLastXHeaders()['x_access_level'] ?? '';
      if ( $access && strpos( $access, 'write' ) === false ) {
        throw new Exception( 'Connected, but this app can only read (X access level: ' . $access . '). In the X developer portal, set the app permissions to Read and Write, then regenerate the access token and secret.' );
      }
      if ( $content && !empty( $content->name ) ) {
        return $content->name;
      }
    }
    return false;
  }

  // x.com/i/web/status/ID opens the post without knowing the account's handle.
  public static function posted_url( $posted_id ) {
    return $posted_id ? 'https://x.com/i/web/status/' . $posted_id : '';
  }

  // v1.1 statuses/show is gone (it failed with an empty error); v2 gives the public metrics.
  // Each read is billed by X on pay-per-use plans, which is why core caches it for a day.
  public function stats( $posted_id, $settings, $account_id ) {
    $connection = $this->create_connection( $settings );
    $connection->setApiVersion( '2' );
    $content = $connection->get( 'tweets/' . $posted_id, [ 'tweet.fields' => 'public_metrics' ] );
    $this->handle_errors( $connection, $content, 'stats' );
    $metrics = $content->data->public_metrics ?? null;
    return [
      'likes' => $metrics->like_count ?? 0,
      'reposts' => $metrics->retweet_count ?? 0,
      'replies' => $metrics->reply_count ?? 0,
    ];
  }
}