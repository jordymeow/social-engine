<?php

class Meow_SCLEGN_MCP {
    private $core;
    private $api;
    private $rest;

    public function __construct( $core, $api ) {
        $this->core = $core;
        $this->api = $api;

        // Initialize everything on 'init' to ensure options are loaded
        add_action( 'init', array( $this, 'init' ), 20 );
    }

    public function init() {
        global $mwai;

        // Only register MCP if enabled AND AI Engine is available
        if ( $this->core->get_option( 'mcp_support', false ) && isset( $mwai ) ) {
            // Register MCP tools
            add_filter( 'mwai_mcp_tools', array( $this, 'register_tools' ) );

            // Handle MCP tool execution
            add_filter( 'mwai_mcp_callback', array( $this, 'handle_tool_execution' ), 10, 4 );
        }
    }

    #region Helpers
    /**
     * Format tool result for MCP protocol.
     * Follows AI Engine's pattern to ensure JSON-RPC compatibility.
     */
    private function format_tool_result( $result ) {
        // If result is a string, wrap it in the MCP content format
        if ( is_string( $result ) ) {
            return [
                'content' => [
                    [
                        'type' => 'text',
                        'text' => $result,
                    ],
                ],
            ];
        }

        // If result has 'content' key, assume it's already properly formatted
        if ( is_array( $result ) && isset( $result['content'] ) ) {
            return $result;
        }

        // If result is an array without 'content' key, wrap it as JSON
        if ( is_array( $result ) ) {
            return [
                'content' => [
                    [
                        'type' => 'text',
                        'text' => wp_json_encode( $result, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE ),
                    ],
                ],
                'data' => $result,
            ];
        }

        // For any other type, convert to string and wrap
        return [
            'content' => [
                [
                    'type' => 'text',
                    'text' => (string) $result,
                ],
            ],
        ];
    }

    /**
     * Build query args for social posts, matching REST endpoint logic.
     * Reuses the same query structure from classes/rest.php:rest_social_posts
     */
    private function build_social_posts_query( $args ) {
        $filterBy = $args['status'] ?? 'all';
        $serviceFilterBy = $args['account_id'] ?? 'all';
        $limit = isset( $args['limit'] ) ? intval( $args['limit'] ) : 10;
        $offset = isset( $args['offset'] ) ? intval( $args['offset'] ) : 0;
        $search = $args['search'] ?? '';
        $startDate = $args['after'] ?? '';
        $endDate = $args['before'] ?? '';
        $wp_post_id = isset( $args['wp_post_id'] ) ? intval( $args['wp_post_id'] ) : null;

        // Map status filter to post_status array
        $post_status = [];
        if ( $filterBy === 'all' ) {
            // The reliable "was it published?" signal is a non-empty sclegn_posted_id, regardless of
            // post_status: a successful publish lands in "publish", but a post can also sit in "future"/"draft".
            // So "all" returns every status and is_published is derived from the meta below.
            $post_status = ['draft', 'future', 'publish'];
        } else if ( $filterBy === 'future' || $filterBy === 'ready' ) {
            $post_status = ['future'];
        } else if ( $filterBy === 'draft' ) {
            $post_status = ['draft'];
        } else if ( $filterBy === 'publish' ) {
            $post_status = ['publish'];
        } else if ( $filterBy === 'trash' ) {
            $post_status = ['trash'];
        } else if ( $filterBy === 'failed' ) {
            // Failed posts have sclegn_post_error meta
            $post_status = ['draft', 'future'];
        }

        $query_args = [
            'post_type' => $this->core->get_social_post_type(),
            'numberposts' => $limit,
            'offset' => $offset,
            'post_status' => $post_status,
            'orderby' => 'post_date',
            'order' => 'ASC',  // Earliest dates first (soonest scheduled posts)
        ];

        // Add date range filtering if provided
        if ( !empty( $startDate ) && !empty( $endDate ) ) {
            $query_args['date_query'] = [
                [
                    'after' => $startDate,
                    'before' => $endDate,
                    'inclusive' => true,
                ]
            ];
        }

        // Filter by account
        if ( $serviceFilterBy !== 'all' ) {
            $query_args['meta_key'] = 'sclegn_account_id';
            $query_args['meta_value'] = $serviceFilterBy;
        }

        // Filter by service type
        if ( !empty( $args['service_type'] ) ) {
            $query_args['meta_query'] = [
                [
                    'key' => 'sclegn_service_type',
                    'value' => $args['service_type'],
                ]
            ];
        }

        // Filter by related WordPress post
        if ( $wp_post_id ) {
            $query_args['meta_query'] = [
                [
                    'key' => 'sclegn_related_postId',
                    'value' => $wp_post_id,
                ]
            ];
        }

        return $query_args;
    }

    /**
     * Format a single social post for MCP output
     */
    private function format_social_post( $post ) {
        $thumbnail_ids = json_decode( get_post_meta( $post->ID, 'sclegn_thumbnails', true ) ) ?? [];
        $thumbnails = [];

        foreach ( $thumbnail_ids as $thumbnail_id ) {
            $thumbnails[] = [
                'id' => $thumbnail_id,
                'url' => wp_get_attachment_image_url( $thumbnail_id, 'thumbnail' ),
                'full_url' => wp_get_attachment_image_url( $thumbnail_id, 'large' ),
                'title' => get_the_title( $thumbnail_id ),
            ];
        }

        $posted_id = get_post_meta( $post->ID, 'sclegn_posted_id', true );
        $error = get_post_meta( $post->ID, 'sclegn_post_error', true );

        // Determine actual publishing state
        // Note: post_status doesn't change to 'publish' after posting (it's commented out in core.php:349)
        // So we check posted_id to determine if actually published
        $is_published = !empty( $posted_id );
        $has_error = !empty( $error );

        return [
            'id' => $post->ID,
            'content' => $post->post_content,
            'status' => $post->post_status,
            'is_published' => $is_published,  // True if actually posted to social media
            'has_error' => $has_error,        // True if posting failed
            'scheduled_date' => $post->post_date,
            'service_type' => get_post_meta( $post->ID, 'sclegn_service_type', true ),
            'account_id' => get_post_meta( $post->ID, 'sclegn_account_id', true ),
            'service_id' => get_post_meta( $post->ID, 'sclegn_service_id', true ),
            'thumbnails' => $thumbnails,
            'post_link' => get_post_meta( $post->ID, 'sclegn_post_link', true ),
            'posted_id' => $posted_id,
            'posted_url' => get_post_meta( $post->ID, 'sclegn_posted_url', true ),
            'error' => $error,
            'related_wp_post_id' => get_post_meta( $post->ID, 'sclegn_related_postId', true ),
        ];
    }
    #endregion

    public function register_tools( $tools ) {

        $tools[] = [
            'name' => 'sclegn_get_account',
            'description' => 'Get Social Engine\'s default social media account. Returns the default account that will be used for posting to social networks (Twitter, Facebook, etc.) if no specific account is specified. Shows account name, service type, account ID and service ID. Use this to confirm which social media account will receive posts when using sclegn_post without specifying an account.',
            'category' => 'Social Engine',
            'inputSchema' => [
                'type' => 'object',
                'properties' => (object) [],
            ],
            'annotations' => [
                'readOnlyHint' => true,
                'destructiveHint' => false,
            ],
        ];

        $tools[] = [
            'name' => 'sclegn_list_accounts',
            'description' => 'List all social media accounts configured in Social Engine. Shows all connected Twitter, Facebook, Instagram, LinkedIn, Pinterest, and Mastodon accounts available for posting. Returns account ID, name, and service type for each. Use name/type filters for partial matching (e.g., name="Twitter" matches "My Twitter Account"). Use this to see which social networks are connected and available for posting via sclegn_post.',
            'category' => 'Social Engine',
            'inputSchema' => [
                'type' => 'object',
                'properties' => [
                    'name' => [
                        'type' => 'string',
                        'description' => 'Filter accounts by name (partial match).',
                    ],
                    'type' => [
                        'type' => 'string',
                        'description' => 'Filter accounts by type (e.g., twitter, facebook, instagram).',
                    ],
                ],
            ],
            'annotations' => [
                'readOnlyHint' => true,
                'destructiveHint' => false,
            ],
        ];

        $tools[] = [
            'name' => 'sclegn_get_posts',
            'description' => 'List Social Engine\'s posting queue/schedule. This shows posts queued for social media publishing (Twitter, Facebook, etc.), NOT WordPress blog posts. Use this to see what\'s scheduled to post to social networks, check drafts waiting to be scheduled, or review already-published social posts. Returns the custom "social_post" post type with scheduled dates, target accounts, content, and images. Check the "is_published" field to see if a post was actually sent to social media (status field may still show "future" after publishing). Example: "Show me what\'s scheduled to post to Twitter this week" or "List all social media drafts".',
            'category' => 'Social Engine',
            'inputSchema' => [
                'type' => 'object',
                'properties' => [
                    'status' => [
                        'type' => 'string',
                        'description' => 'Filter by status: "future" (scheduled, may include already-posted), "publish" (explicitly marked published), "draft" (saved but not scheduled), "trash", "failed", or "all" (everything). Default: "all". Note: Posts keep "future" status after publishing; check "is_published" field to see if actually posted.',
                    ],
                    'account_id' => [
                        'type' => 'string',
                        'description' => 'Filter by specific social media account ID (get IDs from sclegn_list_accounts). Use this to see posts queued for a specific Twitter/Facebook/etc. account.',
                    ],
                    'service_type' => [
                        'type' => 'string',
                        'description' => 'Filter by service type (twitter, facebook, instagram, mastodon, linkedin, pinterest).',
                    ],
                    'after' => [
                        'type' => 'string',
                        'description' => 'Posts scheduled after this date (YYYY-MM-DD format).',
                    ],
                    'before' => [
                        'type' => 'string',
                        'description' => 'Posts scheduled before this date (YYYY-MM-DD format).',
                    ],
                    'wp_post_id' => [
                        'type' => 'integer',
                        'description' => 'Get social media posts that were auto-created for a specific WordPress blog post. Use this to see all Twitter/Facebook/etc. posts generated from a single blog article.',
                    ],
                    'search' => [
                        'type' => 'string',
                        'description' => 'Search post content (not yet implemented).',
                    ],
                    'limit' => [
                        'type' => 'integer',
                        'description' => 'Maximum posts to return. Default: 10.',
                    ],
                    'offset' => [
                        'type' => 'integer',
                        'description' => 'Number of posts to skip for pagination. Default: 0.',
                    ],
                ],
            ],
            'annotations' => [
                'readOnlyHint' => true,
                'destructiveHint' => false,
            ],
        ];

        $tools[] = [
            'name' => 'sclegn_get_post',
            'description' => 'Get complete details of a specific Social Engine post from the posting queue. This retrieves a single social media post that\'s scheduled/drafted/published to networks like Twitter or Facebook. Returns the post content, images, scheduled date/time, target social account, current status, posted ID (if already published), error message (if failed), and the related WordPress blog post if it was auto-scheduled. Use this to inspect a specific queued social post, not a WordPress blog post.',
            'category' => 'Social Engine',
            'inputSchema' => [
                'type' => 'object',
                'properties' => [
                    'post_id' => [
                        'type' => 'integer',
                        'description' => 'Social Engine post ID (from the social media posting queue), NOT a WordPress blog post ID. Get this ID from sclegn_get_posts.',
                    ],
                ],
                'required' => ['post_id'],
            ],
            'annotations' => [
                'readOnlyHint' => true,
                'destructiveHint' => false,
            ],
        ];

        $tools[] = [
            'name' => 'sclegn_post',
            'description' => 'Create a new post in Social Engine\'s queue to publish to social media networks (Twitter, Facebook, Instagram, etc.). This does NOT create a WordPress blog post - it creates a social media post to be sent to external platforms. Set status="publish" to post to social media immediately, "draft" to save without scheduling, or "future" to schedule for later. Can target specific social accounts or use the default. Example: "Post this to Twitter now" or "Schedule this for my Facebook page tomorrow".',
            'category' => 'Social Engine',
            'inputSchema' => [
                'type' => 'object',
                'properties' => [
                    'content' => [
                        'type' => 'string',
                        'description' => 'Post text content.',
                    ],
                    'images' => [
                        'type' => 'array',
                        'items' => [
                            'type' => 'integer',
                        ],
                        'description' => 'Array of WordPress media IDs to attach as images.',
                    ],
                    'status' => [
                        'type' => 'string',
                        'description' => 'Post status: "publish" (post now), "draft" (save), or "future" (schedule). Default: "publish".',
                    ],
                    'use_default_account' => [
                        'type' => 'boolean',
                        'description' => 'Use default account. If false, provide service_id, account_id, and service_type. Default: true.',
                    ],
                    'service_id' => [
                        'type' => 'string',
                        'description' => 'Service ID from sclegn_list_accounts (required if not using default).',
                    ],
                    'account_id' => [
                        'type' => 'string',
                        'description' => 'Account ID from sclegn_list_accounts (required if not using default).',
                    ],
                    'service_type' => [
                        'type' => 'string',
                        'description' => 'Service type from sclegn_list_accounts (required if not using default).',
                    ],
                ],
                'required' => ['content'],
            ],
            'annotations' => [
                'readOnlyHint' => false,
                'destructiveHint' => false,
            ],
        ];

        $tools[] = [
            'name' => 'sclegn_update_post',
            'description' => 'Update an existing Social Engine post in the publishing queue. This edits posts scheduled for social media platforms, NOT WordPress blog posts. Change the social media content, attached images, scheduled time, publishing status, or target social account. Use this to reschedule a social post (change date), edit a draft before it posts (change content), or redirect to a different account (change service_id/account_id). Example: "Reschedule that Twitter post to tomorrow at 3pm" or "Edit the Facebook post to add an image".',
            'category' => 'Social Engine',
            'inputSchema' => [
                'type' => 'object',
                'properties' => [
                    'post_id' => [
                        'type' => 'integer',
                        'description' => 'Social Engine post ID to update (from sclegn_get_posts), NOT a WordPress blog post ID.',
                    ],
                    'content' => [
                        'type' => 'string',
                        'description' => 'New post text content.',
                    ],
                    'images' => [
                        'type' => 'array',
                        'items' => ['type' => 'integer'],
                        'description' => 'New array of media IDs.',
                    ],
                    'date' => [
                        'type' => 'string',
                        'description' => 'New scheduled date/time (YYYY-MM-DD HH:MM:SS format). Use for rescheduling.',
                    ],
                    'status' => [
                        'type' => 'string',
                        'description' => 'New status: "future", "publish", or "draft".',
                    ],
                    'service_id' => [
                        'type' => 'string',
                        'description' => 'Change to different service ID.',
                    ],
                    'account_id' => [
                        'type' => 'string',
                        'description' => 'Change to different account ID.',
                    ],
                    'service_type' => [
                        'type' => 'string',
                        'description' => 'Change to different service type.',
                    ],
                ],
                'required' => ['post_id'],
            ],
            'annotations' => [
                'readOnlyHint' => false,
                'destructiveHint' => false,
            ],
        ];

        $tools[] = [
            'name' => 'sclegn_delete_post',
            'description' => 'Delete a Social Engine post from the publishing queue. This removes a scheduled/drafted/failed social media post, NOT a WordPress blog post. Removes it from the schedule so it won\'t post to social networks. Use force=true to permanently delete, or force=false to move to trash. Example: "Cancel that scheduled Twitter post" or "Delete all failed Facebook posts".',
            'category' => 'Social Engine',
            'inputSchema' => [
                'type' => 'object',
                'properties' => [
                    'post_id' => [
                        'type' => 'integer',
                        'description' => 'Social Engine post ID to delete (from sclegn_get_posts), NOT a WordPress blog post ID.',
                    ],
                    'force' => [
                        'type' => 'boolean',
                        'description' => 'True to permanently delete, false to trash. Default: false.',
                    ],
                ],
                'required' => ['post_id'],
            ],
            'annotations' => [
                'readOnlyHint' => false,
                'destructiveHint' => true,
            ],
        ];

        $tools[] = [
            'name' => 'sclegn_publish_now',
            'description' => 'Immediately publish a Social Engine post to social media right now. Takes a draft or scheduled social media post and bypasses the schedule to publish it to the configured social network (Twitter, Facebook, etc.) immediately. This does NOT publish a WordPress blog post - it publishes to external social platforms. Perfect for "post this to Twitter right now" workflows.',
            'category' => 'Social Engine',
            'inputSchema' => [
                'type' => 'object',
                'properties' => [
                    'post_id' => [
                        'type' => 'integer',
                        'description' => 'Social Engine post ID to publish to social media immediately (from sclegn_get_posts), NOT a WordPress blog post ID.',
                    ],
                ],
                'required' => ['post_id'],
            ],
            'annotations' => [
                'readOnlyHint' => false,
                'destructiveHint' => false,
            ],
        ];

        return $tools;
    }

    public function handle_tool_execution( $result, $tool, $args, $id ) {
        // Only handle our tools
        if ( strpos( $tool, 'sclegn_' ) !== 0 ) {
            return $result;
        }

        // Ensure API is initialized
        if ( !$this->api ) {
            return $this->format_tool_result( [ 'success' => false, 'error' => 'Social Engine API not initialized' ] );
        }

        try {
            switch( $tool ) {
                case 'sclegn_get_account':
                    $account = $this->api->get_account();
                    return $this->format_tool_result( $account );

                case 'sclegn_list_accounts':
                    $name = $args['name'] ?? null;
                    $type = $args['type'] ?? null;
                    $accounts = $this->api->list_accounts( $type, $name );
                    return $this->format_tool_result( $accounts );

                case 'sclegn_get_posts':
                    $query_args = $this->build_social_posts_query( $args );

                    // Get total count (without limit/offset)
                    $count_args = $query_args;
                    $count_args['numberposts'] = -1;
                    $count_args['offset'] = 0;
                    $count_args['fields'] = 'ids';  // Only get IDs for performance
                    $all_post_ids = get_posts( $count_args );
                    $total_count = is_array( $all_post_ids ) ? count( $all_post_ids ) : 0;

                    // Get paginated posts
                    $posts = get_posts( $query_args );

                    $formatted_posts = [];
                    foreach ( $posts as $post ) {
                        $formatted_posts[] = $this->format_social_post( $post );
                    }

                    $response = [
                        'posts' => $formatted_posts,
                        'total' => $total_count,  // Total matching posts
                        'returned' => count( $formatted_posts ),  // Posts in this page
                        'limit' => $query_args['numberposts'],
                        'offset' => $query_args['offset'],
                    ];

                    return $this->format_tool_result( $response );

                case 'sclegn_get_post':
                    $post_id = intval( $args['post_id'] ?? 0 );
                    if ( !$post_id ) {
                        return $this->format_tool_result( [ 'success' => false, 'error' => 'post_id required' ] );
                    }

                    $post = get_post( $post_id );
                    if ( !$post || $post->post_type !== $this->core->get_social_post_type() ) {
                        return $this->format_tool_result( [ 'success' => false, 'error' => 'Social post not found' ] );
                    }

                    return $this->format_tool_result( $this->format_social_post( $post ) );

                case 'sclegn_post':
                    $content = $args['content'] ?? '';
                    $images  = $args['images']  ?? [];
                    $status  = $args['status']  ?? 'publish';

                    $use_default_account = $args['use_default_account'] ?? true;
                    $service_id          = $args['service_id']   ?? null;
                    $account_id          = $args['account_id']   ?? null;
                    $service_type        = $args['service_type'] ?? null;

                    if ( $use_default_account ) {
                        $default_account = $this->api->get_account();
                        $service_id      = $default_account['serviceId'];
                        $account_id      = $default_account['accountId'];
                        $service_type    = $default_account['type'];
                    }

                    $post_account = [
                        'serviceId'   => $service_id,
                        'accountId'   => $account_id,
                        'type'        => $service_type,
                    ];

                    $post_content = [
                        'text' => $content,
                        'media'  => $images,
                    ];

                    // FIX: Correct argument order - account, content, publish (boolean)
                    $publish = ( $status === 'publish' );
                    $post_id = $this->api->post(
                        $post_account,
                        $post_content,
                        $publish
                    );

                    return $this->format_tool_result( [ 'post_id' => $post_id, 'status' => $status ] );

                case 'sclegn_update_post':
                    $post_id = intval( $args['post_id'] ?? 0 );
                    if ( !$post_id ) {
                        return $this->format_tool_result( [ 'success' => false, 'error' => 'post_id required' ] );
                    }

                    $post = get_post( $post_id );
                    if ( !$post || $post->post_type !== $this->core->get_social_post_type() ) {
                        return $this->format_tool_result( [ 'success' => false, 'error' => 'Social post not found' ] );
                    }

                    // Get current values
                    $date = isset( $args['date'] ) ? new DateTime( $args['date'] ) : new DateTime( $post->post_date );
                    $content = $args['content'] ?? $post->post_content;
                    $status = $args['status'] ?? $post->post_status;
                    $thumbnail_ids = isset( $args['images'] ) ? $args['images'] : ( json_decode( get_post_meta( $post_id, 'sclegn_thumbnails', true ) ) ?? [] );

                    $service_id = $args['service_id'] ?? get_post_meta( $post_id, 'sclegn_service_id', true );
                    $account_id = $args['account_id'] ?? get_post_meta( $post_id, 'sclegn_account_id', true );
                    $service_type = $args['service_type'] ?? get_post_meta( $post_id, 'sclegn_service_type', true );

                    $this->core->update_social_post(
                        $post_id,
                        $date,
                        $content,
                        $status,
                        $thumbnail_ids,
                        $service_id,
                        $account_id,
                        $service_type
                    );

                    return $this->format_tool_result( [ 'post_id' => $post_id, 'updated' => true ] );

                case 'sclegn_delete_post':
                    $post_id = intval( $args['post_id'] ?? 0 );
                    $force = $args['force'] ?? false;

                    if ( !$post_id ) {
                        return $this->format_tool_result( [ 'success' => false, 'error' => 'post_id required' ] );
                    }

                    // Scope deletion to social posts only, so this tool can't trash arbitrary WordPress posts.
                    $post = get_post( $post_id );
                    if ( !$post || $post->post_type !== $this->core->get_social_post_type() ) {
                        return $this->format_tool_result( [ 'success' => false, 'error' => 'Social post not found' ] );
                    }

                    $deleted = wp_delete_post( $post_id, $force );

                    if ( !$deleted ) {
                        return $this->format_tool_result( [ 'success' => false, 'error' => 'Failed to delete post' ] );
                    }

                    return $this->format_tool_result( [ 'post_id' => $post_id, 'deleted' => true, 'permanent' => $force ] );

                case 'sclegn_publish_now':
                    $post_id = intval( $args['post_id'] ?? 0 );

                    if ( !$post_id ) {
                        return $this->format_tool_result( [ 'success' => false, 'error' => 'post_id required' ] );
                    }

                    $post = get_post( $post_id );
                    if ( !$post || $post->post_type !== $this->core->get_social_post_type() ) {
                        return $this->format_tool_result( [ 'success' => false, 'error' => 'Social post not found' ] );
                    }

                    // Publish the post immediately. post() catches the network's error and stores it on the
                    // post, so read it back: this used to answer "published" even when X refused the post.
                    $this->core->post( $post_id );
                    $error = get_post_meta( $post_id, 'sclegn_post_error', true );
                    if ( $error ) {
                        return $this->format_tool_result( [ 'post_id' => $post_id, 'published' => false, 'error' => $error ] );
                    }

                    return $this->format_tool_result( [
                        'post_id' => $post_id,
                        'published' => true,
                        'posted_id' => get_post_meta( $post_id, 'sclegn_posted_id', true ),
                        'posted_url' => get_post_meta( $post_id, 'sclegn_posted_url', true ),
                    ] );

                default:
                    return $this->format_tool_result( [ 'success' => false, 'error' => 'Unknown tool: ' . $tool ] );
            }

        } catch ( Exception $e ) {
            return $this->format_tool_result( [ 'success' => false, 'error' => 'Exception: ' . $e->getMessage() ] );
        }
    }
}
