<?php

class Meow_SCLEGN_UI {
	private $core = null;

	function __construct( $core ) {
		$this->core = $core;
		add_action( 'admin_menu', [ $this, 'admin_menu' ] );
		add_action( 'admin_bar_menu', [ $this, 'admin_bar_menu' ], 100 );
	}



	function admin_menu() {
		$access = $this->core->can_access_features();
		if ( $access ) {
			add_submenu_page( 'edit.php', 'Social Engine Dashboard', __( 'Social Posts', 'social-engine' ), 'read',
				'sclegn_dashboard', array( $this, 'cleaner_dashboard' ), 1 );
		}
	}

	function admin_bar_menu() {
		global $wp_admin_bar;
		$access = $this->core->can_access_features();
		if ( $access ) {
			$wp_admin_bar->add_menu( array(
				'id' => 'sclegn_dashboard',
				'title' => __( '<span style="margin-top: 2px;" class="ab-icon dashicons dashicons-share"></span> Social Posts', 'social-engine' ),
				'href' => admin_url( 'edit.php?page=sclegn_dashboard' )
			) );
		}
	}

	public function cleaner_dashboard() {
		echo wp_kses_post( '<div id="sclegn-dashboard"></div>' );
	}
}
