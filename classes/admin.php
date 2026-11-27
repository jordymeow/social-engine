<?php
class Meow_SCLEGN_Admin extends MeowKit_SCLEGN_Admin {

	public $core;

	public function __construct( $core ) {
		parent::__construct( SCLEGN_PREFIX, SCLEGN_ENTRY, SCLEGN_DOMAIN, class_exists( 'MeowPro_SCLEGN_Core' ) );
		if ( is_admin() ) {
			add_action( 'admin_menu', array( $this, 'app_menu' ) );

			// Load the scripts only if they are needed by the current screen
			$page = isset( $_GET["page"] ) ? $_GET["page"] : null;
			$is_sclegn_screen = in_array( $page, [ 'sclegn_settings', 'sclegn_dashboard' ] );
			$is_meowapps_dashboard = $page === 'meowapps-main-menu';

			global $pagenow;
			$is_page_all_posts = $pagenow === 'edit.php' && (!isset($_GET['post_type']) || $_GET['post_type'] === 'post');
			$is_page_all_custom_posts = $pagenow === 'edit.php' && isset($_GET['post_type']);

			if ( $is_meowapps_dashboard || $is_sclegn_screen || $is_page_all_posts || $is_page_all_custom_posts ) {
				add_action( 'admin_enqueue_scripts', array( $this, 'admin_enqueue_scripts' ) );
			}
		}
		$this->core = $core;
		add_action( 'admin_notices', array( $this, 'failures_notice' ) );
		add_action( 'admin_init', array( $this, 'dismiss_failures_notice' ) );
	}

	// Failed posts used to fail quietly for months (only visible with the logs on). This shows them on
	// every admin screen, with X's real error, until dismissed; a newer failure brings it back.
	function failures_notice() {
		if ( !current_user_can( 'manage_options' ) ) {
			return;
		}
		$dismissed = (int) get_user_meta( get_current_user_id(), 'sclegn_failures_dismissed', true );
		$after = gmdate( 'Y-m-d H:i:s', max( $dismissed, time() - 60 * DAY_IN_SECONDS ) );
		$failed = get_posts( [
			'post_type' => $this->core->get_social_post_type(),
			'post_status' => 'draft',
			'posts_per_page' => 50,
			'orderby' => 'modified',
			'order' => 'DESC',
			'date_query' => [ [ 'column' => 'post_modified_gmt', 'after' => $after ] ],
			'meta_query' => [ [ 'key' => 'sclegn_post_error', 'compare' => 'EXISTS' ] ],
		] );
		if ( !$failed ) {
			return;
		}
		$last = $failed[0];
		$service = ucfirst( get_post_meta( $last->ID, 'sclegn_service_type', true ) );
		$error = get_post_meta( $last->ID, 'sclegn_post_error', true );
		$dismiss = wp_nonce_url( add_query_arg( 'sclegn_dismiss_failures', '1' ), 'sclegn_dismiss_failures' );
		printf(
			'<div class="notice notice-error"><p><strong>Social Engine:</strong> %s Last one (%s, %s): <code>%s</code></p><p><a href="%s">Open Social Engine</a> &nbsp;·&nbsp; <a href="%s">Dismiss</a></p></div>',
			esc_html( sprintf( _n( '%d social post failed to publish recently.', '%d social posts failed to publish recently.', count( $failed ), 'social-engine' ), count( $failed ) ) ),
			esc_html( $service ),
			esc_html( mysql2date( 'Y/m/d H:i', $last->post_modified ) ),
			esc_html( $error ),
			esc_url( admin_url( 'admin.php?page=sclegn_dashboard' ) ),
			esc_url( $dismiss )
		);
	}

	function dismiss_failures_notice() {
		if ( empty( $_GET['sclegn_dismiss_failures'] ) || !current_user_can( 'manage_options' ) ) {
			return;
		}
		check_admin_referer( 'sclegn_dismiss_failures' );
		update_user_meta( get_current_user_id(), 'sclegn_failures_dismissed', time() );
		wp_safe_redirect( remove_query_arg( [ 'sclegn_dismiss_failures', '_wpnonce' ] ) );
		exit;
	}

	function admin_enqueue_scripts() {
		// Load the scripts
		// Both bundles share one version, so it follows whichever changed last: a change that only
		// touches the vendor bundle (NekoUI) would otherwise keep its old copy in the browser cache.
		$bundles = array_filter( array( SCLEGN_PATH . '/app/index.js', SCLEGN_PATH . '/app/vendor.js' ), 'file_exists' );
		$cache_buster = $bundles ? max( array_map( 'filemtime', $bundles ) ) : SCLEGN_VERSION;
		wp_register_script( 'sclegn_social_engine-vendor', SCLEGN_URL . 'app/vendor.js',
			['wp-element', 'wp-i18n'], $cache_buster
		);
		wp_register_script( 'sclegn_social_engine', SCLEGN_URL . 'app/index.js',
			['sclegn_social_engine-vendor', 'wp-i18n'], $cache_buster
		);
		wp_set_script_translations( 'sclegn_social_engine', 'social-engine' );
		wp_enqueue_script('sclegn_social_engine' );

		// Localize and options
		wp_localize_script( 'sclegn_social_engine', 'sclegn_social_engine', [
			'api_url' => rest_url( 'social-engine/v1' ),
			'rest_url' => rest_url(),
			'plugin_url' => SCLEGN_URL,
			'prefix' => SCLEGN_PREFIX,
			'domain' => SCLEGN_DOMAIN,
			'is_pro' => class_exists( 'MeowPro_SCLEGN_Core' ),
			// Installed vs latest version for the header line (common/premium/renewal.php).
			'version_info' => apply_filters( SCLEGN_PREFIX . '_meowapps_version_info', null ),
			'is_registered' => !!$this->is_registered(),
			'rest_nonce' => wp_create_nonce( 'wp_rest' ),
			'post_types' => $this->core->make_post_type_list( $this->core->get_post_types() ),
			'post_tags' =>  $this->core->get_post_tags(),
			'languages' => $this->core->get_available_languages(),
			'options' => $this->core->get_client_options(),
		]);
	}

	function is_registered() {
		return apply_filters( SCLEGN_PREFIX . '_meowapps_is_registered', false, SCLEGN_PREFIX );
	}

	function app_menu() {
		add_submenu_page( 'meowapps-main-menu', 'Social Engine', 'Social Engine', 'manage_options',
			'sclegn_settings', array( $this, 'admin_settings' ) );
	}

	function admin_settings() {
		echo wp_kses_post( '<div id="sclegn-admin-settings"></div>' );
	}
}

?>