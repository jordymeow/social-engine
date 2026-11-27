<?php

class Meow_SCLEGN_Core
{
	public $admin = null;
	public $is_rest = false;
	public $is_cli = false;
	public $site_url = null;
	public $services = array(   );
	protected $social_post_type = 'social_post';

	private $default_template = "📣 Read our new article: {title} | {excerpt:10} \n\n 🔗 Read more at: {url}.";

	protected $allowed_thumbnail_mimes = [
		'jpg' => 'image/jpeg',
		'jpeg' => 'image/jpeg',
		'png' => 'image/png',
		'gif' => 'image/gif',
	];
	protected $day_ISO8601_numeric_representation = [
		'1' => 'monday',
		'2' => 'tuesday',
		'3' => 'wednesday',
		'4' => 'thursday',
		'5' => 'friday',
		'6' => 'saturday',
		'7' => 'sunday',
	];
	private static $plugin_option_name = 'sclegn_options';
	private $option_name = 'sclegn_options';

	public function __construct(  )
	{
		global $mwse;
		$this->site_url = get_site_url(  );
		$this->is_rest = MeowKit_SCLEGN_Helpers::is_rest(  );
		$this->is_cli = defined( 'WP_CLI' ) && WP_CLI;

		//Public API
		$mwse = new Meow_SCLEGN_API( $this );

		// Actions
		add_action( 'plugins_loaded', array( $this, 'plugins_loaded' ) );
		add_action( 'init', array( $this, 'init' ) );
		add_action( 'transition_post_status', array( $this, 'transition_post_status' ), 10, 3 );
		add_action( 'wp_after_insert_post', array( $this, 'after_insert_post' ), 10, 4 );
		add_filter( 'post_row_actions', array( $this, 'add_post_row_actions' ), 10, 2 );

		// Services
		new Meow_SCLEGN_Services_Twitter(  $this );
		new Meow_SCLEGN_Services_Facebook(  $this );
		new Meow_SCLEGN_Services_Instagram(  );
		new Meow_SCLEGN_Services_Mastodon(  );

		if ( class_exists( 'MeowPro_SCLEGN_Core' ) ) {
			new MeowPro_SCLEGN_Core( $this );
		}

		//MCP
		new Meow_SCLEGN_MCP( $this, $mwse );
	}

	public function plugins_loaded(  )
	{
		// Part of the core, settings and stuff
		$this->admin = new Meow_SCLEGN_Admin( $this );

		// Only for REST
		if ( $this->is_rest ) {
			new Meow_SCLEGN_Rest( $this, $this->admin );
		}

		// Dashboard
		if ( is_admin(  ) ) {
			new Meow_SCLEGN_UI( $this, $this->admin );
		}

		global $sclegn;
		$sclegn = $this;
	}


	public function get_services(  )
	{
		return $this->get_option( 'services', array(  ) );
	}

	public function get_modules(  )
	{
		return apply_filters( 'sclegn_modules', array(  ) );
	}

	public function get_accounts(  )
	{
		return apply_filters( 'sclegn_accounts', array(  ) );
	}

	public function get_service_settings( $id )
	{
		$services = $this->get_services(  );
		foreach ( $services as $service ) {
			if ( $service['id'] === $id ) {
				return $service;
			}
		}
		return null;
	}

	public function get_service_instance( $type )
	{
		$services = $this->get_modules(  );
		foreach ( $services as $service ) {
			if ( $service['type'] === $type ) {
				return $service['instance'];
			}
		}
		return null;
	}

	function transition_post_status( $newStatus, $oldStatus, $post )
	{
		
		// For Social Engine Posts (  the social post is actually posted when the status is changed to publish  )
		if ( 
			$oldStatus !== 'publish' && $oldStatus !== 'new' && $newStatus === 'publish'
			&& $post->post_type === $this->social_post_type
		 ) {
			$this->post( $post->ID );
			$this->log(   "TRANSITION {$post->ID} (  {$post->post_type}  ): {$oldStatus} => {$newStatus}"   );
		}

		// For WordPress Posts
		// Memo: At this point, the post's feature image has not been registered yet.
		// TODO: ...
	}

	function after_insert_post( $post_id, $post, $old_status, $post_before )
	{
		if ( 'publish' !== $post->post_status||( $post_before && 'publish' === $post_before->post_status )||wp_is_post_revision( $post_id ) || $post->post_type === $this->social_post_type ) {
			return;
		}

		$auto_schedules = $this->get_option( 'auto_schedules', [] );
		if ( empty( $auto_schedules ) ) {
			$this->log( "🔴 AFTER INSERT POST {$post_id} (  {$post->post_type}  ): {$old_status} => {$post->post_status} (  No auto schedule cards configured  )" );
			return;
		}

		foreach ( $auto_schedules as $card ) {
			$card_name = !empty( $card['name'] ) ? $card['name'] : ( $card['id'] ?? 'unknown' );

			// A card with "Disabled" timing (0) does nothing.
			if ( empty( $card['timing'] ) ) {
				continue;
			}

			if ( ! $this->post_matches_card( $post, $card ) ) {
				$this->log( "🔴 AFTER INSERT POST {$post_id} (  {$post->post_type}  ): Not matching card '{$card_name}'" );
				continue;
			}

			$this->auto_schedule_card( $post, $card );
			$this->log( "🟢 AFTER INSERT POST {$post_id} (  {$post->post_type}  ): Scheduled via card '{$card_name}'" );
		}
	}

	// Whether a WordPress post matches an auto schedule card's filters
	// (post type, tags, language).
	protected function post_matches_card( $post, $card )
	{
		$post_types = isset( $card['post_types'] ) ? $card['post_types'] : [];
		if ( empty( $post_types ) || !in_array( $post->post_type, $post_types ) ) {
			return false;
		}

		$post_tags = isset( $card['post_tags'] ) ? $card['post_tags'] : [];
		if ( !empty( $post_tags ) ) {
			$tags = wp_get_post_tags( $post->ID );
			$tag_ids = array_map( function ( $tag ) {
				return $tag->term_id;
			}, $tags );

			$intersect = array_intersect( $post_tags, $tag_ids );
			if ( empty( $intersect ) ) {
				return false;
			}
		}

		$language = isset( $card['language'] ) ? $card['language'] : '';
		if ( !empty( $language ) ) {
			$post_language = $this->get_post_language( $post->ID );
			if ( $post_language && $post_language !== $language ) {
				return false;
			}
		}

		return true;
	}

	function add_post_row_actions( $actions, $post )
	{
		if ( $post->post_type ) {
			$template = $this->get_option( 'template',  $this->default_template );
			if ( empty( $template ) ) {
				$template = $this->default_template;
			}

			$use_featured_image = $this->get_option( 'use_featured_image', true );

			$thumbnails = [];
			$thumbnail_ids = [];
			$thumbnail_urls = [];
			$thumbnail_id = get_post_thumbnail_id( $post->ID );
			if ( $thumbnail_id && $use_featured_image) {
				$thumbnail_url = wp_get_attachment_image_url( $thumbnail_id, 'thumbnail' );
				$zoom_url = wp_get_attachment_image_url( $thumbnail_id, 'large' );
				$medium_url = wp_get_attachment_image_url( $thumbnail_id, 'medium' );
				$thumbnails[] = [
					'id' => $thumbnail_id,
					'url' => $thumbnail_url,
					'zoom_url' => $zoom_url,
					'medium_url' => $medium_url,
					'title' => get_the_title( $thumbnail_id ),
				];
				$thumbnail_ids[] = $thumbnail_id;
				$thumbnail_urls[] = $thumbnail_url;
			}

			$content = $this->replace_template_variables( $template, $post );


			$thumbnails = wp_json_encode( $thumbnails );
			$thumbnail_ids = wp_json_encode( $thumbnail_ids );
			$thumbnail_urls = wp_json_encode( $thumbnail_urls );

			// Properly escape the content for use in JavaScript
			$content_js = esc_js( $content );
			$thumbnails_js = esc_js( $thumbnails );
			$thumbnail_ids_js = esc_js( $thumbnail_ids );
			$thumbnail_urls_js = esc_js( $thumbnail_urls );

			$actions['createSocialPost'] = '<a style="cursor:pointer;" class="sclegn-create-social-post" 
				onclick="window.sclegnProps = { 
					postContent: \'' . $content_js . '\', 
					postThumbnails: \'' . $thumbnails_js . '\',
					postThumbnailIds: \'' . $thumbnail_ids_js . '\',
					postThumbnailUrls: \'' . $thumbnail_urls_js . '\'
				}; window.dispatchEvent(  new CustomEvent(  \'sclegnPropsChange\', { detail: window.sclegnProps }  )  );">Create Social Post</a>';
		}
		return $actions;
	}

	// Renders the Template Text setting (or the default one) for the given post.
	public function apply_template( $post )
	{
		$template = $this->get_option( 'template', $this->default_template );
		if ( empty( $template ) ) {
			$template = $this->default_template;
		}
		return $this->replace_template_variables( $template, $post );
	}

	function replace_template_variables( $template, $post )
	{
		$replacements = [
			'{title}' => html_entity_decode( get_the_title( $post->ID ), ENT_QUOTES | ENT_HTML5, 'UTF-8' ),
			'{url}' => get_permalink( $post->ID ),
			'{date}' => get_the_date( '', $post->ID ),
			'{tags}' => html_entity_decode( strip_tags( get_the_tag_list( '', ', ', '', $post->ID ) ), ENT_QUOTES | ENT_HTML5, 'UTF-8' ),
			'{author}' => get_the_author_meta( 'display_name', $post->post_author ),
			'{user}' => wp_get_current_user()->display_name,
			'{site}' => get_bloginfo( 'name' ),
		];

		//Handle content with word limit
		preg_match( '/{content:(\d+)}/', $template, $matches );
		if ( !empty( $matches ) ) {
			$word_limit = intval( $matches[1] );
			$content = wp_trim_words( $post->post_content, $word_limit );
			$replacements[$matches[0]] = html_entity_decode( $content, ENT_QUOTES | ENT_HTML5, 'UTF-8' );
		} else {
			$replacements['{content}'] = html_entity_decode( $post->post_content, ENT_QUOTES | ENT_HTML5, 'UTF-8' );
		}

		// Handle excerpt with word limit
		preg_match( '/{excerpt:(\d+)}/', $template, $matches );
		if ( !empty( $matches ) ) {
			$word_limit = intval( $matches[1] );
			$excerpt = wp_trim_words( get_the_excerpt( $post->ID ), $word_limit );
			$replacements[$matches[0]] = html_entity_decode( $excerpt, ENT_QUOTES | ENT_HTML5, 'UTF-8' );
		} else {
			$replacements['{excerpt}'] = html_entity_decode( get_the_excerpt( $post->ID ), ENT_QUOTES | ENT_HTML5, 'UTF-8' );
		}

		// Handle ACF fields
		preg_match_all( '/{acf:([^}]+)}/', $template, $acf_matches );
		if ( !empty( $acf_matches[1] ) ) {
			foreach ( $acf_matches[1] as $acf_field ) {
				$acf_value = get_field( $acf_field, $post->ID );
				if ( is_array( $acf_value ) ) {
					// If the ACF field is an array, implode it into a comma-separated string
					$acf_value = implode( ', ', array_filter( $acf_value ) );
				} elseif ( is_object( $acf_value ) ) {
					// If it's an object (  like for relationship fields  ), try to get a meaningful string representation
					$acf_value = ( method_exists( $acf_value, '__toString' ) ) ? ( string )$acf_value : '';
				}
				$replacements['{acf:' . $acf_field . '}'] = $acf_value ? $acf_value : '';
			}
		}


		return str_replace( array_keys( $replacements ), array_values( $replacements ), $template );
	}

	public function request_service( $settings, $action, $params )
	{
		$instance = $this->get_service_instance( $settings['type'] );
		return $instance->request_service( $settings, $action, $params );
	}

	// Returns the unique and valid URLs found in a text.
	public function extract_urls( $content )
	{
		if ( empty( $content ) || !preg_match_all( '#\bhttps?://[^\s<>"\'\)\]]+#i', $content, $matches ) ) {
			return [];
		}
		$urls = [];
		foreach ( $matches[0] as $url ) {
			// Trailing punctuation is usually part of the sentence, not of the URL.
			$url = rtrim( $url, '.,;:!?' );
			if ( filter_var( $url, FILTER_VALIDATE_URL ) && !in_array( $url, $urls, true ) ) {
				$urls[] = $url;
			}
		}
		return $urls;
	}

	public function resolve_post_link( $post_link, $content )
	{
		$valid_url = filter_var( $post_link, FILTER_VALIDATE_URL );

		if ( $valid_url ) {
			return $post_link;
		} else {
			$this->log( "The link is not valid: $post_link. It will be ignored." );
		}
		
		$use_post_link = $this->get_option( 'use_post_link', false );
		if( $use_post_link ) {
			$urls = $this->extract_urls( $content );
			if ( count( $urls ) === 1 ) {
				$this->log( "The link was extracted from the content: {$urls[0]}." );
				return $urls[0];
			}
		}
		
		return null;
	}

	public function post( $post_id )
	{
		try {
			// Get the social post.
			$post = get_post( $post_id );

			// Idempotency guard: never publish the same social post twice.
			// WordPress can re-fire transition_post_status (e.g. a post left in the
			// 'future' status gets re-published by wp-cron), which would otherwise
			// post a duplicate. A non-empty sclegn_posted_id means it was already sent.
			if ( get_post_meta( $post_id, 'sclegn_posted_id', true ) ) {
				$this->log( "Skipping social post {$post_id}: already published (sclegn_posted_id is set)." );
				return;
			}

			$post_link = $this->resolve_post_link(
				get_post_meta( $post_id, 'sclegn_post_link', true ),
				$post->post_content
			);
			$thumbnail_ids = json_decode( get_post_meta( $post->ID, 'sclegn_thumbnails', true ) ) ?? [];
			$thumbnail_paths = [];
			$thumbnail_urls = [];

			foreach ( $thumbnail_ids as $thumbnail_id ) {
				$attached_file  = get_attached_file( $thumbnail_id, true );
				$thumbnail_path = $attached_file ? realpath( $attached_file ) : null;
				$thumbnail_url  = wp_get_attachment_image_url( $thumbnail_id, 'large' );
			
				if ( !$thumbnail_path && !$thumbnail_url ) {
					throw new Error( 'Cannot find the attached image. Please check if the image exists.' );
				}
			
				// Fall back to URL if path isn't available.
				$thumbnail_path = $thumbnail_path ?: $thumbnail_url;
			
				$thumbnail_paths[] = $thumbnail_path;
				$thumbnail_urls[]  = $thumbnail_url;
			}
			
			$social_post = [
				'id' => $post->ID,
				'post_content' => $post->post_content,
				'post_link' => $post_link,
				'thumbnail_ids' => $thumbnail_ids,
				'thumbnail_paths' => $thumbnail_paths,
				'thumbnail_urls' => $thumbnail_urls,
				'post_date' => $post->post_date,
				'service_type' => get_post_meta( $post->ID, 'sclegn_service_type', true ),
				'account_id' => get_post_meta( $post->ID, 'sclegn_account_id', true ),
				'service_id' => get_post_meta( $post->ID, 'sclegn_service_id', true ),
				'post_status' => $post->post_status,
			];
	
			// Publish the social post.
			$settings = $this->get_service_settings( $social_post['service_id'] );
			// The service type of the social post is the priority when there's a difference between the social post and settings.
			$type = $social_post['service_type'] !== $settings['type'] ? $social_post['service_type'] : $settings['type'];
			$instance = $this->get_service_instance( $type );
			$result = $instance->post( $social_post, $settings );
	
			// Store the ID returned by the service posted to.
			update_post_meta( $post_id, 'sclegn_posted_id', $result['posted_id'] );
			if ( !empty( $result['posted_url'] ) ) {
				update_post_meta( $post_id, 'sclegn_posted_url', $result['posted_url'] );
			}

			//Remove any previous error message
			delete_post_meta( $post_id, 'sclegn_post_error' );
	
			// Update post
			$postDate = new DateTime( $result['post_date'] );
			$post_title = 'Published on ' . $postDate->format( 'Y/m/d' ) . ' at ' .
				$postDate->format( 'H:i:s' ) . ' for ' . ucfirst( $social_post['service_type'] );
			$post_date = $result['post_date'];
			$update_post = [
				'ID' => $social_post['id'],
				'post_title' => $post_title,
				//'post_status' => 'publish',
				'post_date' => $post_date,
				'post_date_gmt' => get_gmt_from_date( $post_date ),
			];
			$updated_post_id = wp_update_post( $update_post, true );
			if ( is_wp_error( $updated_post_id ) ) {
				throw new Exception( implode( ',', $updated_post_id->get_error_messages() ) );
			}
		} catch ( \Throwable $e ) {
			// Log the error message.
			$this->log( "The social post ID: {$post_id} failed to post. Error: {$e->getMessage()}" );
			// Delete the social post associated with this ID.
			//wp_delete_post( $post_id, true );

			// instead of deleting the post let's add a post meta that indicates the post failed to publish with the actual error message.
			update_post_meta( $post_id, 'sclegn_post_error', $e->getMessage() );
			// Set the post status to draft to prevent it from being displayed as published.
			wp_update_post( [
				'ID' => $post_id,
				'post_status' => 'draft',
			] );

			// Exit the function gracefully.
			return;
		}
	}

	protected function get_day( $schedule_post_date )
	{
		$day_ISO8601 = $schedule_post_date->format( 'N' );
		return $this->day_ISO8601_numeric_representation[$day_ISO8601];
	}

	protected function is_time_slot_available( $account_id, $schedule_post_date )
	{
		$args = [
			'post_type' => $this->social_post_type,
			'numberposts' => 1,
			'post_status' => ['draft', 'future'],
			'meta_key' => 'sclegn_account_id',
			'meta_value' => $account_id,
			'date_query' => [
				[
					'year'  => $schedule_post_date->format( 'Y' ),
					'month' => $schedule_post_date->format( 'm' ),
					'day'   => $schedule_post_date->format( 'd' ),
					'hour'  => $schedule_post_date->format( 'H' ),
					'minute' => $schedule_post_date->format( 'i' ),
				],
			],
		];
		$posts = get_posts( $args );
		return empty( $posts );
	}

	protected function is_time_future( $post_date )
	{
		$now = new DateTime( current_time( 'Y-m-d H:i:s' ) );
		return $post_date >= $now;
	}

	// Moves social posts (typically failed ones) into the next free posting slots of their
	// account, oldest first so their order is kept. Skips locked days and slots already taken.
	// Returns [ post_id => 'Y-m-d H:i:s' ], or null for a post with no slot in the next two years.
	public function reschedule_to_free_slots( $post_ids ) {
		$defaults = $this->get_option( 'defaults', [] );
		$locked = array_map( function ( $date ) {
			return ( new DateTime( $date ) )->format( 'Y-m-d' );
		}, $this->get_option( 'locked_dates', [] ) );
		$now = new DateTime( current_time( 'Y-m-d H:i:s' ) );

		$posts = array_filter( array_map( 'get_post', $post_ids ), function ( $post ) {
			return $post && $post->post_type === $this->social_post_type && $post->post_status !== 'publish';
		} );
		usort( $posts, function ( $a, $b ) {
			return strcmp( $a->post_date, $b->post_date );
		} );

		$results = [];
		foreach ( $posts as $post ) {
			$account_id = get_post_meta( $post->ID, 'sclegn_account_id', true );
			$setting = current( array_filter( $defaults, function ( $v ) use ( $account_id ) {
				return isset( $v['accountId'] ) && $v['accountId'] === $account_id;
			} ) );
			$results[ $post->ID ] = $setting ? $this->find_free_slot( $account_id, $setting['postTime'] ?? [], $locked, $now ) : null;
			if ( !$results[ $post->ID ] ) {
				continue;
			}
			$date = $results[ $post->ID ];
			wp_update_post( [
				'ID' => $post->ID,
				'post_status' => 'future',
				'post_date' => $date,
				'post_date_gmt' => get_gmt_from_date( $date ),
				'edit_date' => true,
			] );
			delete_post_meta( $post->ID, 'sclegn_post_error' );
		}
		return $results;
	}

	protected function find_free_slot( $account_id, $post_times, $locked, $now ) {
		$day = clone $now;
		for ( $i = 0; $i < 730; $i++, $day->modify( '+1 day' ) ) {
			$times = $post_times[ $this->get_day( $day ) ]['times'] ?? [];
			if ( !$times || in_array( $day->format( 'Y-m-d' ), $locked, true ) ) {
				continue;
			}
			usort( $times, function ( $a, $b ) {
				return ( $a['hours'] * 60 + $a['minutes'] ) - ( $b['hours'] * 60 + $b['minutes'] );
			} );
			foreach ( $times as $time ) {
				$slot = ( clone $day )->setTime( (int)$time['hours'], (int)$time['minutes'] );
				if ( $slot > $now && $this->is_time_slot_available( $account_id, $slot ) ) {
					return $slot->format( 'Y-m-d H:i:s' );
				}
			}
		}
		return null;
	}

	protected function attempt_creating_auto_schedule_post(
		$times,
		$post_date,
		$account,
		$post_content,
		$post_thumbnail_ids,
		$post_id,
		$status = 'future'
	 ) {
		foreach ( $times as $time ) {
			$post_date->setTime( $time['hours'], $time['minutes'] );
			$is_future = $this->is_time_future( $post_date );
			$is_available = $this->is_time_slot_available( $account['accountId'], $post_date );
			$this->log( '[REVIVE] Testing time ' . $post_date->format('Y-m-d H:i:s') . ' - Future: ' . ($is_future ? 'YES' : 'NO') . ', Available: ' . ($is_available ? 'YES' : 'NO') );
			if ( $is_future && $is_available ) {

				$post_data = [
					'date'          => $post_date,
					'content'       => $post_content,
					'status'        => $status,
					'thumbnail_ids' => $post_thumbnail_ids,
					'service_id'    => $account['serviceId'],
					'account_id'    => $account['accountId'],
					'account_type'  => $account['type'],
				];
				$post_data = apply_filters( 'sclegn_post_data', $post_data, $post_id );

				return $this->create_social_post( 
					$post_data['date'],
					$post_data['content'],
					$post_data['status'],
					$post_data['thumbnail_ids'],
					$post_data['service_id'],
					$post_data['account_id'],
					$post_data['account_type']
				 );
			}
		}
		return false;
	}

	public function auto_schedule( $post )
	{
		$defaults = $this->get_option( 'defaults', [] );
		$auto_schedule_posts = $this->get_option( 'auto_schedule_posts', null );
		if ( empty( $auto_schedule_posts ) ) {
			return;
		}
		$this->create_social_post_by_post( $post, $auto_schedule_posts, $defaults );
	}

	// Schedule a WordPress post using a single auto schedule card. Each card carries
	// its own timing and its own list of target services (accountIds).
	public function auto_schedule_card( $post, $card )
	{
		$timing   = isset( $card['timing'] ) ? $card['timing'] : 0;
		$services = isset( $card['services'] ) ? $card['services'] : [];
		$card_id  = isset( $card['id'] ) ? $card['id'] : null;

		if ( empty( $timing ) ) {
			return;
		}
		if ( empty( $services ) ) {
			$this->log( 'Auto schedule card "' . ( $card['name'] ?? $card_id ) . '" has no services. Skipping.' );
			return;
		}

		$defaults = $this->get_option( 'defaults', [] );
		$this->create_social_post_by_post( $post, $timing, $defaults, null, false, $services, $card_id );
	}

	// Whether a social post already exists for a given WordPress post, account and
	// auto schedule card. Used to avoid the same card duplicating its own posts.
	protected function auto_schedule_card_post_exists( $post_id, $account_id, $card_id )
	{
		$posts = get_posts( [
			'post_type'   => $this->social_post_type,
			'numberposts' => 1,
			'post_status' => ['draft', 'future'],
			'fields'      => 'ids',
			'meta_query'  => [
				'relation' => 'AND',
				[
					'key'     => 'sclegn_related_postId',
					'value'   => $post_id,
					'compare' => '=',
				],
				[
					'key'     => 'sclegn_account_id',
					'value'   => $account_id,
					'compare' => '=',
				],
				[
					'key'     => 'sclegn_auto_schedule_id',
					'value'   => $card_id,
					'compare' => '=',
				],
			],
		] );
		return ! empty( $posts );
	}

	public function revive_as_social_post( $post_id, $account_id, $use_post_enhancer = false, $as_draft = false )
	{
		$all_defaults = $this->get_option( 'defaults', [] );
		$defaults = [];
		foreach ( $all_defaults as $setting ) {
			if ( $setting['accountId'] === $account_id ) {
				$defaults[] = $setting;
				break;
			}
		}
		if ( !count( $defaults ) ) {
			throw new Exception( 'The Default data of the account does not exist. Please check the its Default setting is completed.' );
		}

		$post = get_post( $post_id );
		$auto_schedule_posts = $this->get_option( 'auto_schedule_posts', null );
		$this->create_social_post_by_post( $post, $auto_schedule_posts, $defaults, $account_id, $use_post_enhancer, null, null, $as_draft );
	}

	// Without a valid API token (checked by the filter), the public API is only for users who can
	// already use Social Engine in the admin: being logged in is not enough (subscribers).
	function can_access_public_api( $action, $request )
	{
		return apply_filters( 'sclegn_allow_public_api', $this->can_access_features(), $action, $request );
	}

	protected function create_social_post_by_post( $post, $auto_schedule_posts, $defaults, $specific_account_id = null, $use_post_enhancer = false, $allowed_services = null, $card_id = null, $as_draft = false )
	{

		// Check if a post related to this post already exists.
		$args = [
			'post_type'   => $this->social_post_type,
			'numberposts' => 1,
			'post_status' => ['draft', 'future'],
			'meta_key'    => 'sclegn_related_postId',
			'meta_value'  => $post->ID,
		];

		// If a specific account is requested (e.g., from Revive), check for that account specifically
		if ( $specific_account_id ) {
			$args['meta_query'] = [
				'relation' => 'AND',
				[
					'key'     => 'sclegn_related_postId',
					'value'   => $post->ID,
					'compare' => '='
				],
				[
					'key'     => 'sclegn_account_id',
					'value'   => $specific_account_id,
					'compare' => '='
				],
			];
			unset( $args['meta_key'] );
			unset( $args['meta_value'] );
		}

		// For card-based auto scheduling, duplicates are handled per account + per
		// card inside the accounts loop below (so different cards can legitimately
		// target the same account). Skip the global existence check here.
		if ( ! $card_id ) {
			$posts = get_posts( $args );
			if ( ! empty( $posts ) ) {
				$this->log( 'Post already exists for post ID: ' . $post->ID . ( $specific_account_id ? ' and account ID: ' . $specific_account_id : '' ) );
				return;
			}
		}

		$schedule_post_content   = $this->apply_template( $post );

		// Apply post enhancer if requested
		if ( $use_post_enhancer && !empty( $schedule_post_content ) ) {
			$this->log( 'Applying post enhancer to content...' );
			$enhanced_content = $this->enhance_post_text( $schedule_post_content, null );
			if ( $enhanced_content ) {
				$schedule_post_content = $enhanced_content;
				$this->log( 'Content enhanced successfully' );
			} else {
				$this->log( 'Post enhancer failed or not available, using original content' );
			}
		}

		$schedule_post_thumbnail_ids = [];
		$use_featured_image = $this->get_option( 'use_featured_image', true );
		if ( $use_featured_image ) {
			$thumbnail_id = get_post_thumbnail_id( $post->ID );
			$this->log( 'Creating social with thumbnail ID: ' . $thumbnail_id );

			$schedule_post_thumbnail_ids = $thumbnail_id ? [$thumbnail_id] : null;
		}
		
		$draft_enabled = $this->get_option( 'draft_enabled', false );

		// When drafts are requested (Revive with "Create as Drafts"), the social posts are
		// created as drafts so they can be reviewed before anything goes out.
		$new_post_status = $as_draft ? 'draft' : 'future';

		$schedule_post_date = new DateTime( $post->post_date );
		if ( $auto_schedule_posts ) {

			if ( $auto_schedule_posts == 1 ) {
				$schedule_post_date->add( new DateInterval( 'PT1M' ) );
			} else {
				$schedule_post_date->add( new DateInterval( 'PT' . $auto_schedule_posts . 'S' ) );
			}

		}
		// If the post_date was in the past, set the date to now.
		$today = new DateTime( current_time( 'Y-m-d H:i:s' ) );
		if ( $schedule_post_date < $today ) {
			$schedule_post_date = clone $today; // Clone to avoid modifying $today
			if ( $auto_schedule_posts ) {
				$schedule_post_date->add( new DateInterval( 'PT' . $auto_schedule_posts . 'S' ) );
			}
			// For Revive posts, always start from tomorrow
			if ( $specific_account_id ) {
				$schedule_post_date->add( new DateInterval( 'P1D' ) );
			}
		}
		$schedule_post_day = $this->get_day( $schedule_post_date );

		$accounts = [];
		$selected_services = $allowed_services !== null ? $allowed_services : $this->get_option( 'selected_services', [] );
		foreach ( $this->get_accounts(  ) as $account ) {

			// If a specific account is requested (e.g., from Revive), only use that account
			if ( $specific_account_id && $account['accountId'] !== $specific_account_id ) {
				continue;
			}

			if( !$specific_account_id && !in_array( $account['accountId'], $selected_services ) ) {
				$this->log( 'Account ID: ' . $account['accountId'] . ' is not in selected services. Skipping.' );
				continue;
			}

			// For card-based scheduling, skip accounts that already have a social post
			// created by this same card for this WordPress post (avoid re-duplicating
			// when the same card runs again). Different cards may still target the same
			// account and produce their own post.
			if ( $card_id && $this->auto_schedule_card_post_exists( $post->ID, $account['accountId'], $card_id ) ) {
				$this->log( 'Social post already exists for account ID: ' . $account['accountId'] . ' and card: ' . $card_id . '. Skipping.' );
				continue;
			}

			if ( empty( $schedule_post_thumbnail_ids ) && ( $account['type'] === 'instagram' || $account['type'] === 'pinterest' ) ) {
				$this->log( 'Instagram and Pinterest requires a thumbnail for the post. Skipping account ID: ' . $account['accountId'] );
				continue;
			}

			$accounts[$account['accountId']] = [
				'accountId' => $account['accountId'],
				'serviceId' => $account['serviceId'],
				'type'      => $account['type'],
			];
		}

		$interval = new DateInterval( 'P1D' );

		// If $defaults is empty, schedule the post for today.
		if ( empty( $defaults ) ) {
			foreach ( $accounts as $account_id => $account ) {
				// Set default post time to now + 1 minute.
				$schedule_post_date = new DateTime( current_time( 'Y-m-d H:i:s' ) );
        		$schedule_post_date->add(new DateInterval('PT1M'));
				
				$schedule_post_day = $this->get_day( $schedule_post_date );

				$hours   = ( int ) $schedule_post_date->format( 'H' );
				$minutes = ( int ) $schedule_post_date->format( 'i' );

				$setting_post_times = [
					$schedule_post_day => [
						'times' => [
							[
								'hours'   => $hours,
								'minutes' => $minutes,
							],
						],
					],
				];

				while ( true ) {
					if ( isset( $setting_post_times[$schedule_post_day] ) ) {
						$id = $this->attempt_creating_auto_schedule_post( 
							$setting_post_times[$schedule_post_day]['times'],
							$schedule_post_date,
							$account,
							$schedule_post_content,
							$schedule_post_thumbnail_ids,
							$post->ID,
							$new_post_status
						 );

						if ( !empty( $id ) ) {
							update_post_meta( $id, 'sclegn_related_postId', $post->ID );
							if ( $card_id ) {
								update_post_meta( $id, 'sclegn_auto_schedule_id', $card_id );
							}
							$this->log( 'Post scheduled successfully with ID: ' . $id );
							if ( $auto_schedule_posts == 1 ) {
								if ( !$draft_enabled && !$as_draft ) {
									$this->log( 'No draft, no defaults, immediate schedule, posting Post ID: ' . $id );
									$this->post( $id );
								}

								if ( $draft_enabled || $as_draft ) {
									$this->log( 'Draft enabled, no defaults, immediate schedule, posting Post ID: ' . $id );
									wp_update_post( [
										'ID'          => $id,
										'post_status' => 'draft',
									] );
								}
							}
							break;
						} else {
							$this->log( 'Failed to schedule post for account ID: ' . $account_id );
						}
					} else {
						$this->log( 'No valid post times for day: ' . $schedule_post_day );
					}

					$schedule_post_date->add( $interval );
					$schedule_post_day = $this->get_day( $schedule_post_date );
				}
			}
		} else {
			foreach ( $defaults as $setting ) {
				$account_id = $setting['accountId'];

				if ( ! isset( $setting['postTime'] ) ) {
					$this->log( 'No post time settings for account ID: ' . $account_id );
					continue;
				}

				// Retrieve the valid post time settings.
				$setting_post_times = [];
				foreach ( $setting['postTime'] as $day_key => $list ) {
					if ( count( $list['times'] ) ) {
						$setting_post_times[$day_key] = $list;
					}
				}

				if ( empty( $setting_post_times ) ) {
					$this->log( 'No valid post times for account ID: ' . $account_id );
					continue;
				}

				while ( true ) {
					$this->log( '[REVIVE] Trying day: ' . $schedule_post_day . ' (' . $schedule_post_date->format('Y-m-d H:i:s') . ')' );
					if ( isset( $setting_post_times[$schedule_post_day] ) ) {
						$this->log( '[REVIVE] Posting times for ' . $schedule_post_day . ': ' . json_encode($setting_post_times[$schedule_post_day]['times']) );
						$id = $this->attempt_creating_auto_schedule_post(
							$setting_post_times[$schedule_post_day]['times'],
							$schedule_post_date,
							$accounts[$account_id],
							$schedule_post_content,
							$schedule_post_thumbnail_ids,
							$post->ID,
							$new_post_status
						 );

						if ( ! empty( $id ) ) {
							update_post_meta( $id, 'sclegn_related_postId', $post->ID );
							if ( $card_id ) {
								update_post_meta( $id, 'sclegn_auto_schedule_id', $card_id );
							}
							$this->log( 'Post scheduled successfully with ID: ' . $id );
							break;
						} else {
							$this->log( 'Failed to schedule post for account ID: ' . $account_id );
						}
					} else {
						$this->log( 'No valid post times for day: ' . $schedule_post_day );
					}

					$schedule_post_date->add( $interval );
					$schedule_post_day = $this->get_day( $schedule_post_date );
				}
			}
		}
	}

	public function post_stats( $post_id )
	{
		$transient = "sclegn_stats_{$post_id}";
		$stats = get_transient( $transient );
		if ( $stats ) {
			return $stats;
		}

		$service_type = get_post_meta( $post_id, 'sclegn_service_type', true );
		$service_id = get_post_meta( $post_id, 'sclegn_service_id', true );
		$posted_id = get_post_meta( $post_id, 'sclegn_posted_id', true );
		$account_id = get_post_meta( $post_id, 'sclegn_account_id', true );
		$settings = $this->get_service_settings( $service_id );

		// The service type of the social post is the priority
		// when the difference between the social post and settings.
		$type = $service_type !== $settings['type'] ? $service_type : $settings['type'];
		$instance = $this->get_service_instance( $type );

		try {
			$stats = $instance->stats( $posted_id, $settings, $account_id );
			set_transient( $transient, $stats, DAY_IN_SECONDS );
			return $stats;
		} catch ( Exception $e ) {
			throw $e;
		}
	}

	public function init(  )
	{
		register_post_type( 
			'social_post',
			[
				'labels' => [
					'name'          => __( 'Social Posts', 'social_engine' ),
					'singular_name' => __( 'Social Post', 'social_engine' ),
				],
				'supports' => [
					'editor',
					'thumbnail',
					'custom-fields',
				],
				'public' => false,
				'show_in_rest' => false
			]
		 );
	}

	public function create_social_post( $date, $content, $status, $thumbnail_ids, $service_id, $account_id, $service_type, $post_link = null )
	{
		$post_date = $date->format( 'Y-m-d H:i:s' );

		$post = [
			'post_title' => 'Scheduled on ' . $date->format( 'Y/m/d' ) . ' at ' . $date->format( 'H:i:s' ) . ' for ' . ucfirst( $service_type ),
			'post_content' => $content,
			'post_date' => $post_date,
			'post_date_gmt' => get_gmt_from_date( $post_date ),
			'post_status' => $status,
			'post_type' => $this->social_post_type,
			'comment_status' => 'closed',
			'ping_status' => 'closed'
		];

		$post_id = wp_insert_post( $post, true );
		if ( is_wp_error( $post_id ) ) {
			throw new Error( implode( ',', $post_id->get_error_messages(  ) ) );
		}

		// Add the thumbnails
		if ( !empty( $thumbnail_ids ) && count( $thumbnail_ids ) ) {
			$formatted_thumbnail_ids = [];
			foreach ( $thumbnail_ids as $thumbnail_id ) {
				$formatted_thumbnail_ids[] = ( string ) $thumbnail_id;
				$this->attach_image_to_social_post( $thumbnail_id, $post_id );
			}
			update_post_meta( $post_id, 'sclegn_thumbnails', json_encode( $formatted_thumbnail_ids ) );
		}

		// Update the metadata
		update_post_meta( $post_id, 'sclegn_service_id', $service_id );
		update_post_meta( $post_id, 'sclegn_account_id', $account_id );
		update_post_meta( $post_id, 'sclegn_service_type', $service_type );
		update_post_meta( $post_id, 'sclegn_post_link', $post_link );

		return $post_id;
	}

	public function update_social_post( $id, $date, $content, $status, $thumbnail_ids, $service_id, $account_id, $service_type )
	{
		$post_date = $date->format( 'Y-m-d H:i:s' );
		$post = [
			'ID' => $id,
			'post_title' => 'Scheduled on ' . $date->format( 'Y/m/d' ) . ' at ' . $date->format( 'H:i:s' ) . ' for '
				. ucfirst( $service_type ),
			'post_date_gmt' => get_gmt_from_date( $post_date ),
			'post_type' => $this->social_post_type,
			'comment_status' => 'closed',
			'ping_status' => 'closed'
		];

		if ( !empty( $content ) ) {
			$post['post_content'] = $content;
		}
		if ( !empty( $post_date ) ) {
			$post['post_date'] = $post_date;
		}
		if ( !empty( $status ) ) {
			$post['post_status'] = $status;
		}

		$post_id = wp_update_post( $post, true );
		if ( is_wp_error( $post_id ) ) {
			throw new Error( implode( ',', $post_id->get_error_messages(  ) ) );
		}

		// Update the thumbnails
		$current_thumbnail_ids = json_decode( $this->get_post_meta_with_default_value( $post_id, 'sclegn_thumbnails', true, '[]' ) );
		$removed_thumbnail_ids = array_diff( $current_thumbnail_ids, $thumbnail_ids );
		foreach ( $removed_thumbnail_ids as $thumbnail_id ) {
			$this->unattach_image_from_social_post( $thumbnail_id, $post_id );
		}
		if ( count( $thumbnail_ids ) ) {
			$formatted_thumbnail_ids = [];
			foreach ( $thumbnail_ids as $thumbnail_id ) {
				$formatted_thumbnail_ids[] = ( string ) $thumbnail_id;
				$this->attach_image_to_social_post( $thumbnail_id, $post_id );
			}
			update_post_meta( $post_id, 'sclegn_thumbnails', json_encode( $formatted_thumbnail_ids ) );
		} else {
			delete_post_meta( $post_id, 'sclegn_thumbnails' );
		}

		// Update the metadata
		update_post_meta( $post_id, 'sclegn_service_id', $service_id );
		update_post_meta( $post_id, 'sclegn_account_id', $account_id );
		update_post_meta( $post_id, 'sclegn_service_type', $service_type );
	}

	// $force_delete bypasses the trash, which is what the bulk Maintenance tools do.
	public function delete_social_posts( $ids, $force_delete = false )
	{
		foreach ( $ids as $id ) {
			$thumbnail_ids = json_decode( $this->get_post_meta_with_default_value( $id, 'sclegn_thumbnails', true, '[]' ) );
			$result = wp_delete_post( $id, $force_delete );
			if ( !$result ) {
				throw new Exception( 'Failed to delete the social post.' );
			}
			foreach ( $thumbnail_ids as $thumbnail_id ) {
				$this->unattach_image_from_social_post( $thumbnail_id, $id );
			}
		}
	}

	public function get_social_post_type(  )
	{
		return $this->social_post_type;
	}

	public function get_allowed_thumbnail_mimes(  )
	{
		return $this->allowed_thumbnail_mimes;
	}

	public function get_recent_photos( $limit = 3, $search = null, $except_post_ids = [] )
	{
		global $wpdb;
		$where_search_clause = $search ? $wpdb->prepare( "AND p.post_content LIKE %s", '%' . $search . '%' ) : '';

		$where_except_post_ids_clause = '';
		if ( count( $except_post_ids ) ) {
			$post_ids_placeholders = implode( ', ', array_fill( 0, count( $except_post_ids ), '%s' ) );
			$where_except_post_ids_clause = $wpdb->prepare( "AND p.ID NOT IN (  " . $post_ids_placeholders . "  )", $except_post_ids );
		}

		return $wpdb->get_results( 
			$wpdb->prepare( 
				"SELECT p.ID, pm1.meta_value 
				FROM $wpdb->posts p 
				INNER JOIN $wpdb->postmeta pm1 ON pm1.post_id = p.ID AND pm1.meta_key = 'sclegn_thumbnails' 
				WHERE p.post_type='social_post' 
				$where_search_clause 
				$where_except_post_ids_clause 
				ORDER BY p.post_modified DESC 
				LIMIT %d, %d",
				0,
				$limit
			 ),
			ARRAY_A
		 );
	}

	function get_published_post_ids( $post_type, $language = '' )
	{
		$query_args = [
			'post_type' => $post_type,
			'post_status' => 'publish',
			'fields' => 'ids',
			'posts_per_page' => -1,
		];

		// Add language filter to query if specified
		if ( !empty( $language ) ) {
			// Polylang support
			if ( function_exists( 'pll_languages_list' ) ) {
				$query_args['lang'] = $language;
			}
			// WPML support
			else if ( defined( 'ICL_LANGUAGE_CODE' ) ) {
				global $sitepress;
				if ( $sitepress ) {
					$sitepress->switch_lang( $language );
				}
			}
		}

		$query = new WP_Query( $query_args );
		$post_ids = $query->posts;

		// Restore WPML language if we switched it
		if ( !empty( $language ) && defined( 'ICL_LANGUAGE_CODE' ) ) {
			global $sitepress;
			if ( $sitepress ) {
				$sitepress->switch_lang( ICL_LANGUAGE_CODE );
			}
		}

		return $post_ids;
	}

	function get_post_types(  )
	{
		global $wpdb;
		return $wpdb->get_col( "SELECT DISTINCT post_type FROM $wpdb->posts" );
	}

	function get_post_tags(  )
	{
		$list = [];
		$tags = get_tags();

		foreach ( $tags as $tag ) {
			$list[$tag->term_id] = $tag->name;
		}

		return $list;
	}

	/**
	 * Get the language code of a post (supports Polylang and WPML)
	 * @param int $post_id The post ID
	 * @return string|null The language code or null if no multilingual plugin is active
	 */
	function get_post_language( $post_id )
	{
		// Check for Polylang
		if ( function_exists( 'pll_get_post_language' ) ) {
			return pll_get_post_language( $post_id );
		}

		// Check for WPML
		if ( function_exists( 'wpml_get_language_information' ) ) {
			$lang_info = wpml_get_language_information( null, $post_id );
			return $lang_info['language_code'] ?? null;
		}

		// Fallback for WPML (older method)
		if ( defined( 'ICL_LANGUAGE_CODE' ) && function_exists( 'icl_object_id' ) ) {
			global $sitepress;
			if ( $sitepress ) {
				$post_language_details = $sitepress->get_element_language_details( $post_id, 'post_' . get_post_type( $post_id ) );
				return $post_language_details->language_code ?? null;
			}
		}

		return null;
	}

	/**
	 * Get all available languages on the site (supports Polylang and WPML)
	 * @return array Array of languages with code => name
	 */
	function get_available_languages()
	{
		$languages = [];

		// Check for Polylang
		if ( function_exists( 'pll_languages_list' ) ) {
			$lang_codes = pll_languages_list();
			$lang_names = pll_languages_list( array( 'fields' => 'name' ) );
			foreach ( $lang_codes as $index => $code ) {
				$languages[$code] = $lang_names[$index];
			}
			return $languages;
		}

		// Check for WPML
		if ( function_exists( 'icl_get_languages' ) ) {
			$wpml_languages = icl_get_languages( 'skip_missing=0' );
			foreach ( $wpml_languages as $lang ) {
				$languages[$lang['code']] = $lang['native_name'];
			}
			return $languages;
		}

		return $languages;
	}


	function make_post_type_list( $post_types )
	{
		$list = [];
		foreach ( $post_types as $post_type ) {
			if ( in_array( $post_type, ['revision', 'social_post', 'wp_global_styles', 'attachment', 'nav_menu_item'] ) ) {
				continue;
			}
			$pt_object = get_post_type_object( $post_type );
			if ( empty( $pt_object ) ) {
				continue;
			}
			if ( property_exists( $pt_object, 'label' ) ) {
				$label = $pt_object->label;
				if ( !empty( $label ) ) {
					$list[$post_type] = $label;
				}
			}
		}
		return $list;
	}

	function attach_image_to_social_post( $image_id, $social_post_id )
	{
		$social_post_ids = $this->get_post_meta_with_default_value( $image_id, 'sclegn_posts', true, [] );
		if ( in_array( $social_post_id, $social_post_ids ) )
			return;

		$new_social_post_ids = [...$social_post_ids, $social_post_id];
		update_post_meta( $image_id, 'sclegn_posts', $new_social_post_ids );
	}

	function unattach_image_from_social_post( $image_id, $social_post_id )
	{
		$social_post_ids = $this->get_post_meta_with_default_value( $image_id, 'sclegn_posts', true, [] );
		$new_social_post_ids = array_filter( $social_post_ids, fn( $value ) => $value !== $social_post_id );
		if ( empty( $new_social_post_ids ) ) {
			delete_post_meta( $image_id, 'sclegn_posts' );
			return;
		}
		update_post_meta( $image_id, 'sclegn_posts', $new_social_post_ids );
	}

	function register_sclegn_posts_post_meta(  )
	{
		global $wpdb;
		$post_ids = $wpdb->get_col( 
			$wpdb->prepare( 
				"SELECT p.ID
				FROM $wpdb->posts p
				INNER JOIN $wpdb->postmeta pm1 ON pm1.post_id = p.ID AND pm1.meta_key = 'sclegn_thumbnails'
				WHERE p.post_type = %s
				AND p.post_status IN (  'draft', 'publish', 'future'  )",
				$this->social_post_type
			 )
		 );
		foreach ( $post_ids as $post_id ) {
			$thumbnail_ids = json_decode( $this->get_post_meta_with_default_value( $post_id, 'sclegn_thumbnails', true, '[]' ) );
			if ( count( $thumbnail_ids ) === 0 ) {
				continue;
			}
			foreach ( $thumbnail_ids as $thumbnail_id ) {
				$this->attach_image_to_social_post( $thumbnail_id, $post_id );
			}
		}
	}

	function get_post_meta_with_default_value( $post_id, $meta_key, $single, $default )
	{
		$meta_value = get_post_meta( $post_id, $meta_key, $single );
		return !!$meta_value ? $meta_value : $default;
	}

	/**
	 *
	 * Roles & Access Rights
	 *
	 */
	public function can_access_settings(  )
	{
		$manage_options = current_user_can( 'manage_options' );
		return apply_filters( 'sclegn_allow_setup', $manage_options );
	}

	public function can_access_features(  )
	{
		$editor = current_user_can( 'administrator' ) || current_user_can( 'editor' ) || current_user_can( 'author' );
		return apply_filters( 'sclegn_allow_usage', $editor );
	}

	public function can_access_moderation_features(  )
	{
		$moderator = current_user_can( 'administrator' ) || current_user_can( 'editor' );
		return apply_filters( 'sclegn_allow_moderation', $moderator );
	}

	#region Options

	static function get_plugin_option_name(  )
	{
		return self::$plugin_option_name;
	}

	function list_options(  )
	{
		return array( 
			'services' => [],
			'defaults' => [],
			'option_checkbox' => false,
			'option_text' => 'Default',
			'locked_dates' => [],
			'draft_enabled' => false,
			'public_api' => false,
			'api_token'	=> null,
			'days_per_page' => 'week',
			'default_service' => null,
			'ai_suggestions' => false,
			'auto_schedule_posts' => 0,
			'auto_schedules' => [],
			'hashtags_groups' => [],
			'migrated_sclegn_posts_meta' => false,
			'template' => '',
			'use_featured_image' => true,
			'logs_enabled' => false,
			'selected_services' => [],
			'selected_post_types' => ['post'],
			'selected_post_tags' => [],
			'selected_language' => '',
			'post_enhancer_enabled' => false,
			'mcp_support' => false,
		 );
	}

	function get_option( $option, $default )
	{
		$options = $this->get_all_options(  );
		return $options[$option] ?? $default;
	}

	function get_all_options(  )
	{
		$options = get_option( $this->option_name, null );
		$options = $this->check_options( $options );

		$modules = $this->get_modules(  );
		$modules_types = array_map( function ( $service ) {
			return $service['type'];
		}, $modules );
		$current_options = array_merge( $options, array( 
			'modules' => $modules_types,
			'accounts' => $this->get_accounts( $options['services'] ),
		 ) );
		// Remove past dates from sclegn_locked_dates option.
		$current_options['locked_dates'] = $this->remove_past_dates( $current_options['locked_dates'] );

		return $current_options;
	}

	// The options as the browser gets them. Only users who can set the plugin up receive the
	// secrets (network keys and tokens, the API token); the dashboard only needs to know which
	// services exist.
	function get_client_options()
	{
		$options = $this->get_all_options();
		if ( $this->can_access_settings() ) {
			return $options;
		}
		unset( $options['api_token'], $options['logs_path'] );
		$public_keys = array_flip( [ 'id', 'name', 'type', 'blue_badge' ] );
		$options['services'] = array_map( function ( $service ) use ( $public_keys ) {
			return array_intersect_key( $service, $public_keys );
		}, $options['services'] ?? [] );
		return $options;
	}

	function remove_past_dates( $dates )
	{
		if ( !count( $dates ) ) {
			return $dates;
		}
		$today = new DateTime( 'today' );
		$newDates = [];
		foreach ( $dates as $date ) {
			$target = new DateTime( $date );
			if ( $target < $today ) {
				continue;
			}
			$newDates[] = $date;
		}
		return $newDates;
	}

	// Upgrade from the old way of storing options to the new way.
	function check_options( $options = [] )
	{
		$plugin_options = $this->list_options(  );
		$options = empty( $options ) ? [] : $options;
		$hasChanges = false;
		foreach ( $plugin_options as $option => $default ) {
			// The option already exists
			if ( isset( $options[$option] ) ) {
				continue;
			}
			// The option does not exist, so we need to add it.
			// Let's use the old value if any, or the default value.
			$options[$option] = get_option( 'sclegn_' . $option, $default );
			delete_option( 'sclegn_' . $option );
			$hasChanges = true;
		}
		if ( !$options['migrated_sclegn_posts_meta'] ) {
			$this->register_sclegn_posts_post_meta(  );
			$options['migrated_sclegn_posts_meta'] = true;
			$hasChanges = true;
		}
		if ( $hasChanges ) {
			update_option( $this->option_name, $options );
		}
		return $options;
	}

	function update_options( $options )
	{
		list( $success, $message, $options ) = $this->sanitize_options_before_update( $options );
		if ( !$success ) {
			return [$success, $message, $options];
		}
		if ( !update_option( $this->option_name, $options, false ) ) {
			return [false, "Could not update options.", $options];
		}
		$options = $this->sanitize_options(  );
		return [true, $message, $options];
	}

	function sanitize_options_before_update( $options )
	{
		// services
		foreach ( $options['services'] as &$service ) {
			if ( empty( $service['id'] ) ) {
				$service['id'] = uniqid(  );

				if ( $service['type'] === 'linkedin' ) {
					$service['redirect_url'] = get_admin_url( null, 'admin.php?page=sclegn_settings&nekoTab=LinkedIn&sclegn_settings_linkedin=' . $service['id'], 'admin' );
				}
				if ( $service['type'] === 'pinterest' ) {
					$service['redirect_uri'] = get_admin_url( null, '', 'admin' );
					$service['state'] = uniqid(  );
				}
			}
			if ( empty( $service['creation'] ) ) {
				$service['creation'] = time(  ) * 1000;
			}
		}

		// locked_dates
		$new_locked_dates = $this->remove_past_dates( $options['locked_dates'] );
		sort( $new_locked_dates );
		$options['locked_dates'] = $new_locked_dates;

		// draft_enabled
		if ( $options['draft_enabled'] === false && $this->exists_draft_posts(  ) ) {
			return [
				false,
				'Please either delete all the drafts or validate all of them before turning off this option.',
				$options,
			];
		}

		return [true, 'OK', $options];
	}

	// Validate and keep the options clean and logical.
	function sanitize_options(  )
	{
		$options = $this->get_all_options(  );
		$option_checkbox = $options['option_checkbox'];
		$option_text = $options['option_text'];
		$hasChanges = false;
		if ( $option_checkbox === '' ) {
			$options['option_checkbox'] = false;
			$hasChanges = true;
		}
		if ( $option_text === '' ) {
			$options['option_text'] = 'Default';
			$hasChanges = true;
		}

		if ( $hasChanges ) {
			update_option( $this->option_name, $options, false );
		}
		return $options;
	}

	function exists_draft_posts(  )
	{
		// Failed posts are also stored as 'draft' (with sclegn_post_error). They are not review
		// drafts, so they must not block the options: they made it impossible to turn on the logs.
		$args = [
			'post_type' => $this->get_social_post_type(  ),
			'post_status' => ['draft'],
			'posts_per_page' => 1,
			'fields' => 'ids',
			'meta_query' => [ [ 'key' => 'sclegn_post_error', 'compare' => 'NOT EXISTS' ] ],
		];
		$posts = get_posts( $args );
		return count( $posts ) > 0;
	}

	function delete_all_drafts_posts(  )
	{
		return $this->delete_all_social_posts_by_status( ['draft'] );
	}

	// Delete every social post matching the given statuses. Returns the number of
	// deleted posts. Used by the Maintenance tools to clean up the queue in one go.
	function delete_all_social_posts_by_status( $statuses )
	{
		$allowed_statuses = ['draft', 'future', 'publish'];
		$statuses = array_values( array_intersect( (array) $statuses, $allowed_statuses ) );
		if ( empty( $statuses ) ) {
			return 0;
		}

		$post_ids = get_posts( [
			'post_type' => $this->get_social_post_type(  ),
			'post_status' => $statuses,
			'numberposts' => -1,
			'fields' => 'ids',
		] );

		if ( empty( $post_ids ) ) {
			return 0;
		}

		$this->delete_social_posts( $post_ids, true );
		return count( $post_ids );
	}

	# endregion

	#region Logs
	function get_logs() {
		$log_file_path = $this->get_logs_path();

		if ( !file_exists( $log_file_path ) ) {
			return "Empty log file.";
		}

		$content = file_get_contents( $log_file_path );
		// $lines = explode( "\n", $content );
		// $lines = array_filter( $lines );
		// $lines = array_reverse( $lines );
		// $content = implode( "\n", $lines );
		return $content;
	}

	function clear_logs() {
		$logPath = $this->get_logs_path();
		if ( file_exists( $logPath ) ) {
			unlink( $logPath );
		}

		$options = $this->get_all_options();
		$options['logs_path'] = null;
		$this->update_options( $options );
	}

	// The logs live in their own folder of the uploads directory, closed to the web (.htaccess for
	// Apache; the unguessable file name covers servers that ignore it, such as nginx).
	private function get_logs_dir() {
		$dir = trailingslashit( wp_upload_dir()['basedir'] ) . 'social-engine/';
		if ( !file_exists( $dir . '.htaccess' ) && wp_mkdir_p( $dir ) ) {
			@file_put_contents( $dir . '.htaccess', "Require all denied\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n" );
			@file_put_contents( $dir . 'index.php', "<?php\n// Silence is golden.\n" );
		}
		return $dir;
	}

	function get_logs_path() {
		$dir = $this->get_logs_dir();
		$path = $this->get_option( 'logs_path', null );
		$is_log = $path && substr( $path, -4 ) === '.log' && strpos( basename( $path ), SCLEGN_PREFIX ) === 0;
		if ( $is_log && dirname( $path ) . '/' === $dir && file_exists( $path ) ) {
			return $path;
		}

		$new_path = $dir . SCLEGN_PREFIX . '_' . wp_generate_password( 16, false ) . '.log';
		// Until 0.9.7 the log was at the root of the uploads directory: bring it along.
		$old_root = trailingslashit( wp_upload_dir()['basedir'] );
		if ( $is_log && dirname( $path ) . '/' === $old_root && file_exists( $path ) ) {
			@rename( $path, $new_path );
		}
		if ( !file_exists( $new_path ) ) {
			@touch( $new_path );
		}
		$options = $this->get_all_options();
		$options['logs_path'] = $new_path;
		$this->update_options( $options );
		return $new_path;
	}

	function log( $data = null ) {
		$enabled = $this->get_option( 'logs_enabled', false );
		if ( !$enabled ) { return; }

		$log_file_path = $this->get_logs_path();
		$fh = @fopen( $log_file_path, 'a' );
		if ( !$fh ) { return false; }
		$date = date( "Y-m-d H:i:s" );
		if ( is_null( $data ) ) {
			fwrite( $fh, "\n" );
		}
		else {
			fwrite( $fh, "$date: {$data}\n" );
		}
		fclose( $fh );
		return true;
	}

	/**
	 * Quick test a post with template and post enhancer
	 * @param WP_Post $post The WordPress post to test
	 * @return string The generated social post content
	 */
	function quick_test_post( $post ) {
		$options = $this->get_all_options();
		$template = $options['template'];
		if ( empty( $template ) ) {
			$template = $this->default_template;
		}
		$post_enhancer_enabled = $options['post_enhancer_enabled'] ?? false;

		if ( empty( $template ) ) {
			throw new Exception( 'Template is empty. Please configure your Template Text in Settings > Dashboard.' );
		}

		// Step 1: Replace template variables
		$content = $this->replace_template_variables( $template, $post );

		$result = "=== Step 1: Template Applied ===\n";
		$result .= $content . "\n\n";

		// Step 2: Apply post enhancer if available and enabled
		$result .= "=== Step 2: Post Enhancer ===\n";
		if ( !$post_enhancer_enabled ) {
			$result .= "Post Enhancer is disabled in Settings > Interface > Post Enhancer.\n";
			$result .= "The content from Step 1 would be used as-is.";
		} else {
			global $mwai;
			if ( !empty( $mwai ) ) {
				$enhanced_content = $this->enhance_post_text( $content, null );
				if ( $enhanced_content ) {
					$result .= $enhanced_content;
				} else {
					$result .= "Post Enhancer is enabled but enhancement failed.";
				}
			} else {
				$result .= "Post Enhancer is enabled but AI Engine is not installed.\n";
				$result .= "Please install AI Engine to use the Post Enhancer feature.";
			}
		}

		return $result;
	}

	function enhance_post_text( $text, $max_chars = null ) {
		global $mwai;
		if ( empty( $mwai ) ) {
			return false;
		}

		$options = $this->get_all_options();
		$prompt_template = $options['post_enhancer_prompt'] ?? "You are rewriting a social media post in the same language as the original. Make it sound natural, human, and engaging, like something a real person would post. You can use emojis naturally. Keep the same meaning and include the URL exactly as it is. Avoid making it sound like a recent discovery or live update — it should feel timeless and authentic. Keep it concise and under {max_chars} characters. Write everything on one line. Return only the rewritten text. The original post is written below:\n\n{current}";

		// Replace variables in the prompt
		$prompt = str_replace( '{current}', $text, $prompt_template );
		$prompt = str_replace( '{max_chars}', $max_chars ?? 'the character limit', $prompt );

		try {
			$enhanced = $mwai->simpleTextQuery( $prompt );
			$enhanced = trim( $enhanced );
			// Remove surrounding quotes if present
			$enhanced = preg_replace( '/^["\']|["\']$/', '', $enhanced );
			return $enhanced;
		} catch ( Exception $e ) {
			$this->log( 'Error enhancing post text: ' . $e->getMessage() );
			return false;
		}
	}

	# endregion
}
