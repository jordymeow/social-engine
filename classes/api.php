<?php

class Meow_SCLEGN_API {

    public $core;
    public $namespace = 'social-engine/api/v1';
    private $bearer_token = null;
    
    public function __construct( $core ) {
        $this->core = $core;
        add_action( 'rest_api_init', array( $this, 'rest_api_init' ) );
    }

    function rest_api_init() {
        $public_api = $this->core->get_option( 'public_api', false );
        if (!$public_api) { return; }

        $this->bearer_token = $this->core->get_option( 'api_token', null );
        if ( !empty( $this->bearer_token ) ) {
            add_filter( 'sclegn_allow_public_api', [ $this, 'auth_via_bearer_token' ], 10, 3 );
        }
        
        register_rest_route( $this->namespace, '/post', array(
            'methods' => 'POST',
            'callback' => array( $this, 'rest_api_post' ),
            'permission_callback' => function ( $request ) {
                return $this->core->can_access_public_api( 'post', $request );
            }
        ) );

        register_rest_route( $this->namespace, '/accounts', array(
            'methods' => 'GET',
            'callback' => array( $this, 'rest_api_accounts' ),
            'permission_callback' => function ( $request ) {
                return $this->core->can_access_public_api( 'accounts', $request );
            }
        ) );

        register_rest_route( $this->namespace, '/account', array(
            'methods' => 'GET',
            'callback' => array( $this, 'rest_api_account' ),
            'permission_callback' => function ( $request ) {
                return $this->core->can_access_public_api( 'account', $request );
            }
        ) );
    }

    #region Helpers
    private function get_default_account() {
        $accounts = $this->core->get_accounts();
        $default_accountID = $this->core->get_option( 'default_service', null );

        $accounts = array_filter( $accounts, function( $account ) use ( $default_accountID ) {
            return $account['accountId'] === $default_accountID;
        } );

        $account = array_shift( $accounts );

        $response = array(
            'name' => $account['name'],
            'type' => $account['type'],
            'serviceId' => $account['serviceId'],
            'accountId' => $account['accountId'],
        );

        return $response;
    }

    private function verify_account( $account ) {
        // Check if the account array has the required keys 
        $required_keys = [ 'serviceId', 'accountId', 'type' ];
        foreach ( $required_keys as $key ) {
            if ( !array_key_exists( $key, $account) || empty ($account[ $key ] ) ) {
                $this->core->log( 'Missing required key in account: ' . $key );
                return false; // Missing required key
            }
        }

        return true; // All required keys are present
    }
    #endregion

    #region REST API

    public function rest_api_post( $request ) {
        $params = $request->get_params();

        $post_date = new DateTime( 'now' );
        $post_content = $params['content'] ?? '';
        $thumbnail_ids = $params['images'] ?? [];

        $post_status = $params['status'] ?? 'publish';
        
        $service_id = $params['service_id'] ?? null;
        $account_id = $params['account_id'] ?? null;
        $service_type = $params['service_type'] ?? null;

        $use_default_account = $params['use_default_account'] ?? true;
        if ($use_default_account) {
            $default_account = $this->get_default_account();
            $service_id = $default_account['serviceId'];
            $account_id = $default_account['accountId'];
            $service_type = $default_account['type'];
        }

        $post_id = $this->core->create_social_post( $post_date, $post_content, $post_status, $thumbnail_ids, $service_id, $account_id, $service_type );

        $response = array(
            'post_id' => $post_id
        );

        if ( $post_status === 'publish' ) {
            $this->core->post( $post_id );
        }

        return rest_ensure_response( $response );
    }

    public function rest_api_account( $request ) {
        return rest_ensure_response( $this->get_default_account() );
    }

    public function rest_api_accounts( $request ) {
        $params = $request->get_params();

        $name = $params['name'] ?? null;
        $type = $params['type'] ?? null;

        // Reuse the shared list_accounts method for consistency
        $response = $this->list_accounts( $type, $name );

        return rest_ensure_response( $response );
    }

    #endregion

    #region Public API

    public function post( $account = [], $content = [], $publish = true )
    {
        if( empty( $account ) ) {
            $account = $this->get_default_account();
        }

        if( empty( $content ) || !is_array( $content ) ) {
            return new WP_Error( 'invalid_content', __( 'Content must be provided.', SCLEGN_DOMAIN ), array( 'status' => 400 ) );
        }

        if( !is_array( $account ) ) {
            return new WP_Error( 'invalid_account', __( 'Account must be an array.', SCLEGN_DOMAIN ), array( 'status' => 400 ) );
        }

        if ( !$this->verify_account( $account ) ) {
            return new WP_Error( 'invalid_account', __( 'Invalid account provided.', SCLEGN_DOMAIN ), array( 'status' => 400 ) );
        }

        $date   = new DateTime( 'now' );
        $status = $publish ? 'publish' : 'draft';
        $text   = array_key_exists( 'text', $content )   ? $content['text']  : '';
        $medias = array_key_exists( 'media', $content )  ? $content['media'] : [];

        $service_id   = $account['serviceId'];
        $account_id   = $account['accountId'];
        $service_type = $account['type'];

        $post_id = $this->core->create_social_post( 
            $date,
            $text, 
            $status,
            $medias,

            $service_id, 
            $account_id,
            $service_type 
        );

         if ( $status === 'publish' ) {
            $this->core->post( $post_id );
        }

        return $post_id;
    }

    public function list_accounts( $type = null, $name = null ) {
        $accounts = $this->core->get_accounts();
        $response = array();

        foreach ( $accounts as $account ) {
            // Use partial matching for name filter (stripos for case-insensitive search)
            $name_matches = ($name === null || stripos( $account['name'], $name ) !== false);
            $type_matches = ($type === null || $account['type'] === $type);

            if ( $name_matches && $type_matches ) {
                $response[] = array(
                    'name' => $account['name'],
                    'type' => $account['type'],
                    'serviceId' => $account['serviceId'],
                    'accountId' => $account['accountId'],
                );
            }
        }

        return $response;
    }

    public function get_account() {
        $default_account = $this->get_default_account();
        return $default_account;
    }

    #region Auth

	public function auth_via_bearer_token( $allow, $feature, $extra ) {
		if ( !empty( $extra ) && !empty( $extra->get_header( 'Authorization' ) ) ) {    
			$token = $extra->get_header( 'Authorization' );
			$token = str_replace( 'Bearer ', '', $token );
			// The token only opens these three API routes: the request stays anonymous, it is never
			// turned into an administrator.
			if ( hash_equals( (string) $this->bearer_token, (string) $token ) ) {
				return true;
			}
		}
		return $allow;
	}

	#endregion


}