// Previous: none
// Current: 0.9.8

const { __ } = wp.i18n;

const i18n = {};

i18n.PENDING = __( 'Pending', 'social-engine' );
i18n.RENAME = __( 'Rename', 'social-engine' );
i18n.TITLE = __( 'Title', 'social-engine' );

i18n.COMMON = {
    DASHBOARD: __( 'Dashboard', 'social-engine' ),
    SETTINGS: __( 'Settings', 'social-engine' ),
    TUTORIAL: __( 'Tutorial', 'social-engine' ),
    LOGS: __( 'Logs', 'seo-engine' ),
    LOGS_DESCRIPTION: __( 'Show all the logs from the SEO Engine processes in a console inside the dashboard.', 'seo-engine' ),
    REFRESH_LOGS: __( 'Refresh Logs', 'seo-engine' ),
    CLEAR_LOGS: __( 'Clear Logs', 'seo-engine' ),
};

export default i18n;

