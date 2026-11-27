<?php

class Meow_SCLEGN_Rest
{
	private $core = null;
	private $namespace = 'social-engine/v1';
	private $admin = null;

	public function __construct( $core, $admin ) {
		if ( !( $core->can_access_features() || $core->can_access_settings() ) ) {
			return;
		} 
		$this->core = $core;
		$this->admin = $admin;
		add_action( 'rest_api_init', array( $this, 'rest_api_init' ) );
	}

	function rest_api_init() {
		try {

			// SETTINGS
			register_rest_route( $this->namespace, '/update_option', array(
				'methods' => 'POST',
				'permission_callback' => array( $this->core, 'can_access_settings' ),
				'callback' => array( $this, 'rest_update_option' )
			) );
			register_rest_route( $this->namespace, '/request_service', array(
				'methods' => 'POST',
				'permission_callback' => array( $this->core, 'can_access_settings' ),
				'callback' => array( $this, 'rest_request_service' )
			) );
			register_rest_route( $this->namespace, '/reset_all_data', array(
				'methods' => 'POST',
				'permission_callback' => array( $this->core, 'can_access_settings' ),
				'callback' => array( $this, 'rest_reset_all_data' )
			) );
			register_rest_route( $this->namespace, '/delete_all_drafts', array(
				'methods' => 'POST',
				'permission_callback' => array( $this->core, 'can_access_settings' ),
				'callback' => array( $this, 'rest_delete_all_drafts' )
			) );
			register_rest_route( $this->namespace, '/delete_all_social_posts', array(
				'methods' => 'POST',
				'permission_callback' => array( $this->core, 'can_access_settings' ),
				'callback' => array( $this, 'rest_delete_all_social_posts' )
			) );
			register_rest_route( $this->namespace, '/add_posting_time', array(
				'methods' => 'POST',
				'permission_callback' => array( $this->core, 'can_access_settings' ),
				'callback' => array( $this, 'rest_add_posting_time' )
			) );
			register_rest_route( $this->namespace, '/enhance_post', array(
				'methods' => 'POST',
				'permission_callback' => array( $this->core, 'can_access_features' ),
				'callback' => array( $this, 'rest_enhance_post' )
			) );
			register_rest_route( $this->namespace, '/quick_test', array(
				'methods' => 'POST',
				'permission_callback' => array( $this->core, 'can_access_settings' ),
				'callback' => array( $this, 'rest_quick_test' )
			) );

			// SETTINGS & DASHBOARD
			register_rest_route( $this->namespace, '/all_settings', array(
				'methods' => 'GET',
				'permission_callback' => array( $this->core, 'can_access_features' ),
				'callback' => array( $this, 'rest_all_settings' ),
			) );

			// DASHBOARD
			register_rest_route( $this->namespace, '/stats', array(
				'methods' => 'GET',
				'permission_callback' => array( $this->core, 'can_access_features' ),
				'callback' => array( $this, 'rest_get_stats' ),
				'args' => array(
					'serviceFilterBy' => array( 'required' => false, 'default' => 'all' ),
				),
			) );
			register_rest_route( $this->namespace, '/post_stats', array(
				'methods' => 'GET',
				'permission_callback' => array( $this->core, 'can_access_features' ),
				'callback' => array( $this, 'rest_get_post_stats' ),
				'args' => array(
					'postId' => array( 'required' => true ),
				),
			) );
			register_rest_route( $this->namespace, '/social_posts', array(
				'methods' => 'GET',
				'permission_callback' => array( $this->core, 'can_access_features' ),
				'callback' => array( $this, 'rest_social_posts' ),
				'args' => array(
					'limit' => array( 'required' => false, 'default' => 10 ),
					'skip' => array( 'required' => false, 'default' => 0 ),
					'filterBy' => array( 'required' => false, 'default' => 'all' ),
					'serviceFilterBy' => array( 'required' => false, 'default' => 'all' ),
					'orderBy' => array( 'required' => false, 'default' => 'post_date' ),
					'order' => array( 'required' => false, 'default' => 'desc' ),
					'search' => array( 'required' => false ),
					'offset' => array( 'required' => false ),
					'order' => array( 'required' => false ),
				)
			) );
			register_rest_route( $this->namespace, '/upload_image', array(
				'methods' => 'POST',
				'permission_callback' => array( $this->core, 'can_access_features' ),
				'callback' => array( $this, 'rest_upload_image' )
			) );
			register_rest_route( $this->namespace, '/create_social_post', array(
				'methods' => 'POST',
				'permission_callback' => array( $this->core, 'can_access_features' ),
				'callback' => array( $this, 'rest_create_social_post' )
			) );
			register_rest_route( $this->namespace, '/update_social_post', array(
				'methods' => 'POST',
				'permission_callback' => array( $this->core, 'can_access_features' ),
				'callback' => array( $this, 'rest_update_social_post' )
			) );
			register_rest_route( $this->namespace, '/delete_social_posts', array(
				'methods' => 'POST',
				'permission_callback' => array( $this->core, 'can_access_features' ),
				'callback' => array( $this, 'rest_delete_social_posts' )
			) );
			register_rest_route( $this->namespace, '/latest_photos', array(
				'methods' => 'GET',
				'permission_callback' => array( $this->core, 'can_access_features' ),
				'callback' => array( $this, 'rest_latest_photos' ),
				'args' => array(
					'search' => array( 'required' => false ),
					'offset' => array( 'required' => false, 'default' => 0 ),
					'except' => array( 'required' => false ),
				)
			) );
			register_rest_route( $this->namespace, '/recent_photos', array(
				'methods' => 'GET',
				'permission_callback' => array( $this->core, 'can_access_features' ),
				'callback' => array( $this, 'rest_recent_photos' ),
				'args' => array(
					'search' => array( 'required' => false )
				)
			) );
			register_rest_route( $this->namespace, '/publish_now', array(
				'methods' => 'POST',
				'permission_callback' => array( $this->core, 'can_access_features' ),
				'callback' => array( $this, 'rest_publish_now' )
			) );
			register_rest_route( $this->namespace, '/reschedule_posts', array(
				'methods' => 'POST',
				'permission_callback' => array( $this->core, 'can_access_features' ),
				'callback' => array( $this, 'rest_reschedule_posts' )
			) );
			register_rest_route( $this->namespace, '/is_moderator', array(
				'methods' => 'GET',
				'permission_callback' => array( $this->core, 'can_access_features' ),
				'callback' => array( $this, 'rest_is_moderator' ),
			) );
			register_rest_route( $this->namespace, '/published_post_ids', array(
				'methods' => 'GET',
				'permission_callback' => array( $this->core, 'can_access_features' ),
				'callback' => array( $this, 'rest_published_post_ids' ),
				'args' => array(
					'postType' => array( 'required' => true ),
				),
			) );
			register_rest_route( $this->namespace, '/revive_post', array(
				'methods' => 'POST',
				'permission_callback' => array( $this->core, 'can_access_moderation_features' ),
				'callback' => array( $this, 'rest_revive_post' )
			) );
			register_rest_route( $this->namespace, '/ai_suggestions', array(
				'methods' => 'POST',
				'permission_callback' => array( $this->core, 'can_access_features' ),
				'callback' => array( $this, 'rest_ai_suggestions' )
			) );
			register_rest_route( $this->namespace, '/ai_format_suggestion', array(
				'methods' => 'POST',
				'permission_callback' => array( $this->core, 'can_access_features' ),
				'callback' => array( $this, 'rest_ai_format_suggestion' )
			) );

			// LOGS
			register_rest_route( $this->namespace, '/get_logs', array(
				'methods' => 'GET',
				'permission_callback' => array( $this->core, 'can_access_settings' ),
				'callback' => array( $this, 'rest_get_logs' )
			) );
			register_rest_route( $this->namespace, '/clear_logs', array(
				'methods' => 'GET',
				'permission_callback' => array( $this->core, 'can_access_settings' ),
				'callback' => array( $this, 'rest_clear_logs' )
			) );
		}
		catch (Exception $e) {
			var_dump($e);
		}
	}

	#region Logs
	function rest_get_logs() {
		$logs = $this->core->get_logs();
		return new WP_REST_Response( [ 'success' => true, 'data' => $logs ], 200 );
	}

	function rest_clear_logs() {
		$this->core->clear_logs();
		return new WP_REST_Response( [ 'success' => true ], 200 );
	}

	#endregion

	/**
	 * SETTINGS
	 */
	function rest_all_settings() {
		return new WP_REST_Response( [
			'success' => true,
			'data' => $this->core->get_client_options()
		], 200 );
	}

	function rest_update_option( $request ) {
		try {
			$params = $request->get_json_params();
			$value = $params['options'];
			list( $success, $message, $options ) = $this->core->update_options( $value );
			$message = __( $message, 'social-engine' );
			return new WP_REST_Response([ 'success' => $success, 'message' => $message, 'options' => $success ? $options : null ], 200 );
		}
		catch ( Exception $e ) {
			return new WP_REST_Response([ 'success' => false, 'message' => $e->getMessage() ], 500 );
		}
	}

	function rest_request_service( $request ) {
		$params = $request->get_json_params();
		$id = isset( $params['id'] ) ? $params['id'] : null;
		$action = isset( $params['action'] ) ? $params['action'] : 'test';
		$params = isset( $params['params'] ) ? $params['params'] : [];
		global $sclegn;
		try {
			$settings = $sclegn->get_service_settings( $id );
			$data = $sclegn->request_service( $settings, $action, $params );
			return new WP_REST_Response( [ 'success' => true, 'data' => $data ], 200 );
		}
		catch (\Exception $e) {
			return new WP_REST_Response( [ 'success' => false, 'message' => $e->getMessage() ], 200 );
		}
		catch (\Throwable $e) {
			return new WP_REST_Response( [ 'success' => false, 'message' => $e->getMessage() ], 200 );
		}
	}

	function rest_reset_all_data() {
		try {
			$post_ids = get_posts( [
				'post_type' => $this->core->get_social_post_type(),
				'numberposts' => -1,
				'post_status' => 'any',
				'fields' => 'ids',
			] );
			if ( !empty( $post_ids ) ) {
				$this->core->delete_social_posts( $post_ids, true );
			}
			delete_option( Meow_SCLEGN_Core::get_plugin_option_name() );
			return new WP_REST_Response([ 'success' => true, 'count' => count( $post_ids ) ], 200 );
		}
		catch (Throwable $e) {
			return new WP_REST_Response([
				'success' => false,
				'message' => $e->getMessage(),
			], 500 );
		}
	}

	function rest_delete_all_drafts() {
		try {
			$count = $this->core->delete_all_drafts_posts();
		} catch (Throwable $e) {
			return new WP_REST_Response([
				'success' => false,
				'message' => $e->getMessage(),
			], 500 );
		}

		return new WP_REST_Response([ 'success' => true, 'count' => $count ], 200 );
	}

	// Delete every social post with the given statuses ('draft', 'future', 'publish').
	function rest_delete_all_social_posts( $request ) {
		$params = $request->get_json_params();
		$statuses = isset( $params['statuses'] ) ? (array) $params['statuses'] : [];

		if ( empty( $statuses ) ) {
			return new WP_REST_Response([
				'success' => false,
				'message' => 'The statuses to delete are missing.',
			], 400 );
		}

		try {
			$count = $this->core->delete_all_social_posts_by_status( $statuses );
		} catch (Throwable $e) {
			return new WP_REST_Response([
				'success' => false,
				'message' => $e->getMessage(),
			], 500 );
		}

		return new WP_REST_Response([ 'success' => true, 'count' => $count ], 200 );
	}

	function rest_add_posting_time( $request ) {
		$account_id = $request->get_param( 'account_id' );
		$day = $request->get_param( 'day' );
		$hours = $request->get_param( 'hours' );
		$minutes = $request->get_param( 'minutes' );

		if ( empty( $account_id ) || empty( $day ) || !isset( $hours ) || !isset( $minutes ) ) {
			return new WP_REST_Response([
				'success' => false,
				'message' => 'Missing required parameters',
			], 400 );
		}

		$options = $this->core->get_all_options();
		$defaults = $options['defaults'] ?? [];

		// Find or create the account default
		$account_default = null;
		$account_index = null;
		foreach ( $defaults as $index => $default ) {
			if ( $default['accountId'] === $account_id ) {
				$account_default = $default;
				$account_index = $index;
				break;
			}
		}

		if ( $account_default === null ) {
			$account_default = [ 'accountId' => $account_id, 'postTime' => [] ];
		}

		if ( !isset( $account_default['postTime'] ) ) {
			$account_default['postTime'] = [];
		}

		$new_post_time = [ 'hours' => $hours, 'minutes' => $minutes ];

		// Handle "everyday" - expand to all days
		if ( $day === 'everyday' ) {
			$all_days = [ 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday' ];
			foreach ( $all_days as $single_day ) {
				if ( !isset( $account_default['postTime'][$single_day] ) ) {
					$account_default['postTime'][$single_day] = [ 'times' => [] ];
				}
				// Check if time already exists
				$exists = false;
				foreach ( $account_default['postTime'][$single_day]['times'] as $time ) {
					if ( $time['hours'] === $hours && $time['minutes'] === $minutes ) {
						$exists = true;
						break;
					}
				}
				if ( !$exists ) {
					$account_default['postTime'][$single_day]['times'][] = $new_post_time;
					// Sort times
					usort( $account_default['postTime'][$single_day]['times'], function( $a, $b ) {
						return intval( $a['hours'] . $a['minutes'] ) - intval( $b['hours'] . $b['minutes'] );
					});
				}
			}
		} else {
			// Single day
			if ( !isset( $account_default['postTime'][$day] ) ) {
				$account_default['postTime'][$day] = [ 'times' => [] ];
			}
			// Check if time already exists
			$exists = false;
			foreach ( $account_default['postTime'][$day]['times'] as $time ) {
				if ( $time['hours'] === $hours && $time['minutes'] === $minutes ) {
					$exists = true;
					break;
				}
			}
			if ( !$exists ) {
				$account_default['postTime'][$day]['times'][] = $new_post_time;
				// Sort times
				usort( $account_default['postTime'][$day]['times'], function( $a, $b ) {
					return intval( $a['hours'] . $a['minutes'] ) - intval( $b['hours'] . $b['minutes'] );
				});
			}
		}

		// Update or add the account default
		if ( $account_index !== null ) {
			$defaults[$account_index] = $account_default;
		} else {
			$defaults[] = $account_default;
		}

		$options['defaults'] = $defaults;
		list( $success, $message, $updated_options ) = $this->core->update_options( $options );

		if ( !$success ) {
			return new WP_REST_Response([
				'success' => false,
				'message' => $message
			], 500 );
		}

		return new WP_REST_Response([
			'success' => true,
			'options' => $updated_options
		], 200 );
	}

	function rest_enhance_post( $request ) {
		$text = $request->get_param( 'text' );
		$max_chars = $request->get_param( 'max_chars' );

		if ( empty( $text ) ) {
			return new WP_REST_Response([
				'success' => false,
				'message' => 'Text is required',
			], 400 );
		}

		$enhanced_text = $this->core->enhance_post_text( $text, $max_chars );

		if ( !$enhanced_text ) {
			return new WP_REST_Response([
				'success' => false,
				'message' => 'Failed to enhance post text',
			], 500 );
		}

		return new WP_REST_Response([
			'success' => true,
			'enhanced_text' => $enhanced_text
		], 200 );
	}

	function rest_quick_test( $request ) {
		$params = $request->get_json_params();
		$post_id = isset( $params['post_id']) ? intval( $params['post_id'] ) : null;

		if ( !$post_id ) {
			return new WP_REST_Response([
				'success' => false,
				'message' => 'Post ID is required',
			], 400 );
		}

		$post = get_post( $post_id );
		if ( !$post ) {
			return new WP_REST_Response([
				'success' => false,
				'message' => 'Post not found',
			], 404 );
		}

		try {
			$result = $this->core->quick_test_post( $post );
			return new WP_REST_Response([
				'success' => true,
				'result' => $result
			], 200 );
		} catch ( Exception $e ) {
			return new WP_REST_Response([
				'success' => false,
				'message' => $e->getMessage()
			], 500 );
		}
	}

	/**
	 * DASHBOARD
	 */
	function rest_get_stats($request) {
		global $wpdb;
		$service = trim( $request->get_param('serviceFilterBy') );
		$failed = "EXISTS ( SELECT 1 FROM $wpdb->postmeta e WHERE e.post_id = p.ID AND e.meta_key = 'sclegn_post_error' )";
		$upcoming = $wpdb->prepare( "post_status = 'future' AND p.post_date >= %s", current_time( 'mysql' ) );
		return new WP_REST_Response( [ 'success' => true, 'data' => array(
			'all' => (int)$this->stat( 'COUNT(*)', "post_status IN ('draft', 'future')", $service ),
			'draft' => (int)$this->stat( 'COUNT(*)', "post_status = 'draft' AND NOT $failed", $service ),
			'failed' => (int)$this->stat( 'COUNT(*)', "post_status = 'draft' AND $failed", $service ),
			'ready' => (int)$this->stat( 'COUNT(*)', "post_status = 'future'", $service ),
			'published' => (int)$this->stat( 'COUNT(*)', "post_status = 'publish'", $service ),
			// Where the dashboard jumps when the current period has nothing to show.
			'next_ready' => $this->stat( 'MIN(p.post_date)', $upcoming, $service ),
			'latest_failed' => $this->stat( 'MAX(p.post_date)', "post_status = 'draft' AND $failed", $service ),
			'latest_published' => $this->stat( 'MAX(p.post_date)', "post_status = 'publish'", $service ),
		) ], 200 );
	}

	function rest_get_post_stats ($request) {
		$post_id = trim( $request->get_param('postId') );
		try {
			return new WP_REST_Response( [
				'success' => true,
				'data' => $this->core->post_stats($post_id)
			] );
		}
		catch ( \Exception $e ) {
			return new WP_REST_Response( [ 'success' => false, 'message' => $e->getMessage() ], 200 );
		}
		catch ( \Throwable $e ) {
			return new WP_REST_Response( [ 'success' => false, 'message' => $e->getMessage() ], 200 );
		}
	}
	function rest_social_posts( $request ) {
		$limit = trim( $request->get_param('limit') );
		$skip = trim( $request->get_param('skip') );
		$filterBy = trim( $request->get_param('filterBy') );
		$serviceFilterBy = trim( $request->get_param('serviceFilterBy') );
		$orderBy = trim( $request->get_param('orderBy') );
		$order = trim( $request->get_param('order') );
		$search = trim( $request->get_param('search') );
		$startDate = trim( $request->get_param('startDate') );
		$endDate = trim( $request->get_param('endDate') );

		$post_status = [];
		if ( $filterBy === 'all' ) {
			$post_status = ['draft', 'future'];
		}
		if ( $filterBy === 'ready' ) {
			$post_status = ['future'];
		}
		else if ( $filterBy === 'draft' ) {
			$post_status = ['draft'];
		}
		else if ( $filterBy === 'published' ) {
			$post_status = ['publish'];
		}

		$args = [
			'post_type' => $this->core->get_social_post_type(),
			'numberposts' => $limit,
			'post_status' => $post_status,
			'orderby' => 'ID',
			'order' => 'ASC',
		];
		
		// Add date range filtering if provided
		if ( !empty($startDate) && !empty($endDate) ) {
			$args['date_query'] = [
				[
					'after' => $startDate,
					'before' => $endDate,
					'inclusive' => true,
				]
			];
		}
		
		if ($serviceFilterBy !== 'all') {
			$args = array_merge($args, [
				'meta_key' => 'sclegn_account_id',
				'meta_value' => $serviceFilterBy,
			]);
		}
		$posts = get_posts( $args );
		$data = [];
		$current_user = wp_get_current_user();
		foreach ($posts as $post) {
			$date = new DateTime($post->post_date);
			$group_date = $date->format('Y-m-d');
			$thumbnail_ids = json_decode(get_post_meta( $post->ID, 'sclegn_thumbnails', true )) ?? [];
			$thumbnail_urls = [];
			$zoom_urls = [];
			$thumbnails = [];
			foreach ($thumbnail_ids as $thumbnail_id) {
				$thumbnail_url = wp_get_attachment_image_url( $thumbnail_id, 'thumbnail' );
				$zoom_url = wp_get_attachment_image_url( $thumbnail_id, 'large' );
				$medium_url = wp_get_attachment_image_url( $thumbnail_id, 'medium' );
				$title = get_the_title( $thumbnail_id );
				$mime = get_post_mime_type( $thumbnail_id );
				$thumbnail_urls[] = $thumbnail_url;
				$zoom_urls[] = $zoom_url;
				$thumbnails[] = [
					'id' => $thumbnail_id,
					'url' => $thumbnail_url,
					'zoom_url' => $zoom_url,
					'medium_url' => $medium_url,
					'title' => $title,
					'mime' => $mime,
				];
			}
			$data[$group_date][] = [
				'id' => $post->ID,
				'post_content' => $post->post_content,
				'post_link' => get_post_meta( $post->ID, 'sclegn_post_link', true),
				'posted_url' => $this->get_posted_url( $post->ID ),
				'error' => get_post_meta( $post->ID, 'sclegn_post_error', true),
				'thumbnail_ids' => $thumbnail_ids,
				'thumbnail_urls' => $thumbnail_urls,
				'thumbnails' => $thumbnails,
				'zoom_urls' => $zoom_urls,
				'post_date' => str_replace('-', '/', $post->post_date),
				'service_type' => get_post_meta( $post->ID, 'sclegn_service_type', true),
				'account_id' => get_post_meta( $post->ID, 'sclegn_account_id', true),
				'service_id' => get_post_meta( $post->ID, 'sclegn_service_id', true),
				'post_status' => $post->post_status,
				'is_author' => $post->post_author == $current_user->ID,
			];
		}
		// Sort by date (ASC)
		ksort($data);

		return new WP_REST_Response( [
			'success' => true,
			'data' => $data,
			'total' => count($posts),
		], 200 );
	}

	function rest_upload_image() {
		// it needs to load these files to use media_handle_upload().
		require_once( ABSPATH . 'wp-admin/includes/image.php' );
		require_once( ABSPATH . 'wp-admin/includes/file.php' );
		require_once( ABSPATH . 'wp-admin/includes/media.php' );

		$attachment_id = media_handle_upload( 'file', 0, [], [
			'test_form' => false,
			'mimes' => $this->core->get_allowed_thumbnail_mimes(),
		] );
		if ( is_wp_error( $attachment_id ) ) {
			$errors = $attachment_id->get_error_messages();
			return new WP_REST_Response([
				'success' => false,
				'message' => implode(',', $errors),
			], 500 );
		}
		return new WP_REST_Response([
			'success' => true,
			'data' => [
				'thumbnail_id' => $attachment_id,
				'thumbnail_url' => wp_get_attachment_thumb_url( $attachment_id ),
				'zoom_url' => wp_get_attachment_image_url( $attachment_id, 'large' ),
				'mime' => get_post_mime_type( $attachment_id ),
			]
		], 200 );
	}

	function rest_create_social_post( $request ) {
		$params = $request->get_json_params();
		$thumbnail_ids = isset( $params['thumbnail_ids']) ? $params['thumbnail_ids'] : null;
		$post_content = isset( $params['post_content']) ? $params['post_content'] : 'This post was sent using Social Engine on WordPress ! Learn more at : https://meowapps.com/ 😼';
		$service_id = isset( $params['service_id']) ? $params['service_id'] : null;
		$account_id = isset( $params['account_id']) ? $params['account_id'] : null;
		$post_link = isset( $params['post_link']) ? $params['post_link'] : null;
		$service_type = isset( $params['service_type']) ? $params['service_type'] : null;
		$post_status = isset( $params['post_status']) ? $params['post_status'] : 'draft';
		$post_date = isset( $params['post_date']) ? new DateTime($params['post_date']) : new DateTime();

		try {
			$post_id = $this->core->create_social_post( $post_date, $post_content, $post_status, $thumbnail_ids, $service_id, $account_id, $service_type, $post_link );
			return new WP_REST_Response([
				'success' => true,
				'data' => [
					'post_id' => $post_id
				]
			], 200 );
		}
		catch (Exception $e) {
			return new WP_REST_Response([
				'success' => false,
				'message' => $e->getMessage(),
			], 500 );
		}
	}

	function rest_update_social_post( $request ) {
		$params = $request->get_json_params();
		$post_id = isset( $params['id']) ? $params['id'] : null;

		if (!$post_id) {
			return new WP_REST_Response([
				'success' => false,
				'message' => 'The post id to update is missing.',
			], 400 );
		}

		$thumbnail_ids = isset( $params['thumbnail_ids']) ? $params['thumbnail_ids'] : null;
		$post_content = isset( $params['post_content']) ? $params['post_content'] : 'This post was updated using Social Engine on WordPress ! Learn more at : https://meowapps.com/ 😼';
		$service_id = isset( $params['service_id']) ? $params['service_id'] : null;
		$account_id = isset( $params['account_id']) ? $params['account_id'] : null;
		$service_type = isset( $params['service_type']) ? $params['service_type'] : null;
		$post_status = isset( $params['post_status']) ? $params['post_status'] : null;
		$post_date = isset( $params['post_date']) ? new DateTime($params['post_date']) : new DateTime();

		if ( in_array( $post_status, ['future', 'publish'] ) ) {
			if ( !$this->core->can_access_moderation_features() ) {
				return new WP_REST_Response([
					'success' => false,
					'message' => "Only moderator of Social Engine can do this.",
				], 500 );
			}
		}

		try {
			$this->core->update_social_post( $post_id, $post_date, $post_content, $post_status, $thumbnail_ids, $service_id, $account_id, $service_type );
			return new WP_REST_Response([ 'success' => true ], 200 );
		}
		catch (Exception $e) {
			return new WP_REST_Response([
				'success' => false,
				'message' => $e->getMessage(),
			], 500 );
		}
	}

	function rest_delete_social_posts( $request ) {
		$params = $request->get_json_params();
		$post_ids = isset( $params['ids']) ? (array)$params['ids'] : null;

		if (!$post_ids) {
			return new WP_REST_Response([
				'success' => false,
				'message' => 'The post id(s) to update is missing.',
			], 400 );
		}

		try {
			$this->core->delete_social_posts($post_ids);
			return new WP_REST_Response([ 'success' => true ], 200 );
		}
		catch (Exception $e) {
			return new WP_REST_Response([
				'success' => false,
				'message' => $e->getMessage(),
			], 500 );
		}
	}

	function rest_latest_photos($request) {
		$search = trim( $request->get_param('search') );
		$offset = trim( $request->get_param('offset') );
		$except = json_decode(trim( $request->get_param('except') ), true);
		$unusedImages = trim( $request->get_param('unusedImages') );

		global $wpdb;
		$searchPlaceholder = $search ? '%' . $search . '%' : '';
		$where_search_clause = $search ? $wpdb->prepare(
			"AND (p.post_title LIKE %s OR p.post_content LIKE %s OR p.post_name LIKE %s) ",
			$searchPlaceholder,
			$searchPlaceholder,
			$searchPlaceholder
		) : '';
		$where_search_clause .= $except && count($except) ? $wpdb->prepare(
			"AND p.ID NOT IN (" . implode(', ', array_fill(0, count($except), '%s')). ")", $except
		) : '';
		$join_clause = '';
		if ( $unusedImages ) {
			$join_clause = "LEFT JOIN $wpdb->postmeta pm ON p.ID = pm.post_id AND pm.meta_key = 'sclegn_posts' ";
			$where_search_clause .= "AND pm.meta_id IS NULL";
		}
		$posts = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT p.ID, p.post_title, p.post_mime_type 
				FROM $wpdb->posts p 
				$join_clause
				WHERE p.post_type='attachment' 
				AND p.post_status='inherit' 
				$where_search_clause 
				ORDER BY p.post_modified DESC 
				LIMIT %d, 23", $offset
			), OBJECT
		);
		$posts_count = (int)$wpdb->get_var(
			"SELECT COUNT(*)
			FROM $wpdb->posts p 
			$join_clause
			WHERE p.post_type='attachment' 
			AND p.post_status='inherit' 
			$where_search_clause"
		);

		$data = [];
		foreach ( $posts as $post ) {
			$file_url = get_attached_file( $post->ID );
			if ( file_exists( $file_url ) ) {
				$data[] = [
					'id' => $post->ID,
					'thumbnail_url' => wp_get_attachment_image_url($post->ID, 'thumbnail'),
					'zoom_url' => wp_get_attachment_image_url($post->ID, 'large'),
					'title' => $post->post_title,
					'filename' => basename( $file_url ),
					'size' => size_format( filesize( $file_url ) ),
					'mime' => $post->post_mime_type,
				];
			}
		}
		return new WP_REST_Response( [
			'success' => true,
			'data' => $data,
			'total' => $posts_count
		], 200 );
	}

	function rest_recent_photos( $request ) {
		$search = trim( $request->get_param('search') );
		$limit = 3;

		$results = $this->core->get_recent_photos($limit, $search);

		$photo_count = 0;
		$fill_photos = false;
		$data = [];
		$thumbnail_ids = [];
		$post_ids = [];
		if (count($results)) {
			foreach ($results as $record) {
				$post_ids[] = $record['ID'];
				$thumbnail_ids = array_merge($thumbnail_ids, json_decode($record['meta_value']) ?? []);

				if (count($thumbnail_ids) >= $limit) {
					$thumbnail_ids = array_slice($thumbnail_ids, 0, $limit);
					$fill_photos = true;
					break;
				}
			}
		}

		// Find more if the thumbnails are less than the $limit.
		if (!$fill_photos) {
			$limit = $limit - $photo_count;
			$results = $this->core->get_recent_photos($limit, null, $post_ids);
			foreach ($results as $record) {
				$thumbnail_ids = array_merge($thumbnail_ids, json_decode($record['meta_value']) ?? []);

				if (count($thumbnail_ids) >= $limit) {
					break;
				}
			}
		}

		foreach ($thumbnail_ids as $thumbnail_id) {
			$data[] = [
				'id' => $thumbnail_id,
				'thumbnail_url' => wp_get_attachment_image_url($thumbnail_id, 'thumbnail'),
			];
		}

		return new WP_REST_Response( [
			'success' => true,
			'data' => $data,
		], 200 );
	}

	function rest_publish_now( $request ) {
		$params = $request->get_json_params();
		$post_id = isset( $params['post_id']) ? $params['post_id'] : null;

		if (!$post_id) {
			return new WP_REST_Response([
				'success' => false,
				'message' => 'The post id to post is missing.',
			], 400 );
		}

		$post_id = absint( $post_id );
		$post = get_post( $post_id );

		if ( !$post ) {
			return new WP_REST_Response([
				'success' => false,
				'message' => 'The post could not be found for the provided post id.',
			], 404 );
		}

		if ( $post->post_type !== $this->core->get_social_post_type() ) {
			return new WP_REST_Response([
				'success' => false,
				'message' => 'The post exists but is not a social post (invalid post type).',
			], 400 );
		}

		if ( !$this->core->can_access_moderation_features() ) {
			return new WP_REST_Response([
				'success' => false,
				'message' => 'Only an administrator or editor can publish this post.',
			], 403 );
		}

		$thumbnail_ids = json_decode( get_post_meta( $post_id, 'sclegn_thumbnails', true ) ) ?? [];
		$allowd_mimes = array_unique( array_values( $this->core->get_allowed_thumbnail_mimes() ) );
		foreach ( $thumbnail_ids as $thumbnail_id ) {
			if ( !in_array( get_post_mime_type( $thumbnail_id ), $allowd_mimes, true ) ) {
				return new WP_REST_Response([
					'success' => false,
					'message' => 'The thumbnail\'s format must be JPEG.',
				], 400 );
			}
		}

		try {
			wp_publish_post( $post_id );
			// post() catches the network's error, stores it and sets the post back to draft, so
			// wp_publish_post() alone always looks like a success.
			$error = get_post_meta( $post_id, 'sclegn_post_error', true );
			if ( $error ) {
				return new WP_REST_Response( [ 'success' => false, 'message' => $error ], 200 );
			}
			return new WP_REST_Response( [ 'success' => true ], 200 );
		}
		catch (\Exception $e) {
			return new WP_REST_Response( [ 'success' => false, 'message' => $e->getMessage() ], 200 );
		}
		catch (\Throwable $e) {
			return new WP_REST_Response( [ 'success' => false, 'message' => $e->getMessage() ], 200 );
		}
	}

	function rest_reschedule_posts( $request ) {
		if ( !$this->core->can_access_moderation_features() ) {
			return new WP_REST_Response( [ 'success' => false, 'message' => 'Only an administrator or editor can reschedule posts.' ], 403 );
		}
		$params = $request->get_json_params();
		$post_ids = array_map( 'absint', (array)( $params['post_ids'] ?? [] ) );
		if ( !$post_ids ) {
			return new WP_REST_Response( [ 'success' => false, 'message' => 'No posts to reschedule.' ], 400 );
		}
		return new WP_REST_Response( [ 'success' => true, 'data' => $this->core->reschedule_to_free_slots( $post_ids ) ], 200 );
	}

	function rest_is_moderator() {
		return new WP_REST_Response( [
			'success' => true,
			'data' => $this->core->can_access_moderation_features()
		], 200 );
	}

	function rest_published_post_ids( $request ) {
		$post_type = trim( $request->get_param('postType') );
		$language = trim( $request->get_param('language') );

		if (!$post_type) {
			return new WP_REST_Response([
				'success' => false,
				'message' => 'The postType is missing.',
			], 400 );
		}

		$post_ids = $this->core->get_published_post_ids( $post_type, $language );

		// The template applied to the latest post, so the user sees what will go out.
		return new WP_REST_Response( [
			'success' => true,
			'data' => $post_ids,
			'preview' => empty( $post_ids ) ? null : $this->core->apply_template( get_post( $post_ids[0] ) ),
		] );
	}

	function rest_ai_format_suggestion( $request ) {
		$params = $request->get_json_params();

		$suggestion = $params['suggestion'];
		$currentCaption = $params['currentCaption'];

		if ( empty( $suggestion ) ) {
			return new WP_REST_Response([
				'success' => false,
				'message' => 'The suggestion is missing.',
			], 400 );
		}

		try {
			global $mwai;

			$prompt = "Using the following suggestions : \n\n $suggestion \n\n ";
			if ( $currentCaption != "" ) { $prompt .= "The current caption is: '$currentCaption'. "; }
			$prompt .= "Generate a caption for the social post. Reply only with the new post caption.";

			$formatted_suggestion = $mwai->simpleTextQuery( $prompt );
			$formatted_suggestion = trim( $formatted_suggestion );
			$formatted_suggestion = str_replace( '"', "", $formatted_suggestion );

			return new WP_REST_Response( [ 'success' => true, 'data' => $formatted_suggestion ], 200 );
		}
		catch ( Exception $e ) {
			return new WP_REST_Response( [ 'success' => false, 'error' => $e->getMessage() ] );
		}

	}

	function rest_ai_suggestions( $request ) {
		$params = $request->get_json_params();

		$media_ids = $params['selectedPhotos'];
		$service_type = $params['socialPostType'];
		$post_content = $params['postContent'];

		try {

			global $mwai;
			if ( empty( $mwai ) ) {
				return new WP_REST_Response([
					'success' => false,
					'message' => 'AI Engine is not available.',
				], 400 );
			}

			$suggestions = array();

			// If no media, use text-only AI suggestions
			if ( empty( $media_ids ) ) {
				$prompt = "Improve and make this social media post more engaging for the $service_type platform.";
				if ( !empty( $post_content ) ) {
					$prompt .= "\nCurrent post content: '$post_content'";
					$prompt .= "\nCorrect any grammar issues, make it more appealing, and suggest improvements.";
				} else {
					$prompt .= "\nGenerate engaging content ideas for a $service_type post.";
				}
				$prompt .= "\nProvide specific tips and suggestions. Format response with HTML tags <ul>, <li> and <b> tags.";

				$suggestions[] = $mwai->simpleTextQuery( $prompt );
			} else {
				// If media exists, use vision AI suggestions
				$prompt = "Analyze this image and generate concise small tips to make an engaging $service_type post about it.";
				if ( $post_content != "" ) { $prompt .= "\nThe post content is: '$post_content'."; }
				$prompt .= "\n\n";
				$prompt .= "Give keywords that would fit the image and generate a caption. Format response with HTML tags <ul>, <li> and <b> tags.";

				foreach ( $media_ids as $media_id ) {

					$thumbnail = wp_get_attachment_image_src( $media_id, 'medium' );
					$thumbnail_path = $thumbnail[0];
					$thumbnail_url = $thumbnail[0];

					if ( empty( $thumbnail_path ) || empty( $thumbnail_url ) ) {
						$media_path = get_attached_file( $media_id );
						$media_url = wp_get_attachment_url( $media_id );
						$thumbnail_path = $media_path;
						$thumbnail_url = $media_url;
					}

					$suggestions[] = $mwai->simpleVisionQuery( $prompt, $thumbnail_url, $thumbnail_path );
				}
			}

			return new WP_REST_Response( [ 'success' => true, 'data' => $suggestions ], 200 );
		}
		catch ( Exception $e ) {
			return new WP_REST_Response( [ 'success' => true, 'error' => $e->getMessage() ] );
		}
	}

	function rest_revive_post( $request ) {
		$params = $request->get_json_params();
		$post_id = isset( $params['post_id']) ? $params['post_id'] : null;
		$account_id = isset( $params['account_id']) ? $params['account_id'] : null;
		$use_post_enhancer = isset( $params['use_post_enhancer']) ? $params['use_post_enhancer'] : false;
		$language = isset( $params['language']) ? $params['language'] : '';
		$as_draft = isset( $params['as_draft']) ? (bool) $params['as_draft'] : false;

		if ( !$post_id || !$account_id ) {
			return new WP_REST_Response([
				'success' => false,
				'message' => 'The post id or account id are missing.',
			], 400 );
		}

		if ( !current_user_can( 'read_post', absint( $post_id ) ) ) {
			return new WP_REST_Response([
				'success' => false,
				'message' => 'You are not allowed to read this post.',
			], 403 );
		}

		// Check if language filter is set and post doesn't match
		if ( !empty( $language ) ) {
			$post_language = $this->core->get_post_language( $post_id );
			if ( $post_language && $post_language !== $language ) {
				// Skip this post instead of crashing
				return new WP_REST_Response([
					'success' => true,
					'skipped' => true,
					'message' => "Post language '{$post_language}' does not match selected language '{$language}'.",
				], 200 );
			}
		}

		try {
			$this->core->revive_as_social_post( $post_id, $account_id, $use_post_enhancer, $as_draft );
			return new WP_REST_Response( [ 'success' => true ] );
		} catch ( Exception $e ) {
			return new WP_REST_Response( [ 'success' => false, 'error' => $e->getMessage() ] );
		}
	}

	/**
	 * Private
	 */
	// X posts published before the link was stored only have their ID; the link follows from it.
	protected function get_posted_url( $post_id ) {
		$url = get_post_meta( $post_id, 'sclegn_posted_url', true );
		if ( !$url && get_post_meta( $post_id, 'sclegn_service_type', true ) === 'twitter' ) {
			$url = Meow_SCLEGN_Services_Twitter::posted_url( get_post_meta( $post_id, 'sclegn_posted_id', true ) );
		}
		return $url;
	}

	// One aggregate (COUNT, MIN, MAX) over the social posts matching $where, for one account or all.
	protected function stat( $select, $where, $serviceFilterBy ) {
		global $wpdb;
		$filter_sql = $this->get_count_filter_sql( $serviceFilterBy );
		$post_type = $this->core->get_social_post_type();
		return $wpdb->get_var( $wpdb->prepare(
			"SELECT $select FROM $wpdb->posts p $filter_sql WHERE p.post_type = %s AND $where", $post_type
		) );
	}

	protected function get_count_filter_sql( $serviceFilterBy ) {
		global $wpdb;
		return $serviceFilterBy !== 'all'
			? $wpdb->prepare(
				"INNER JOIN $wpdb->postmeta pm ON p.ID = pm.post_id 
				AND pm.meta_key = 'sclegn_account_id' AND pm.meta_value = %s ", $serviceFilterBy
			)
			: '';
	}
}
