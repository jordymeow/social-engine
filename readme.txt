=== Social Engine ===
Contributors: TigrouMeow
Tags: social, media, scheduling, twitter, facebook
Donate link: https://www.patreon.com/meowapps
Requires at least: 6.0
Tested up to: 7.1
Stable tag: 0.9.8
Requires PHP: 8.1
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Your own social media scheduler: plan and auto post to X, Facebook, Instagram and Mastodon. No subscription fees. AI and MCP built in.

== Description ==

**Social Engine is the self-hosted social media scheduler for WordPress.** Connect directly to X (Twitter), Facebook, Instagram and Mastodon. No middleman, no monthly fees, complete control.

Unlike Buffer, Hootsuite, or Later, Social Engine runs entirely on your WordPress site. Your data stays yours, the connections use your own app credentials, and there's no monthly subscription. Set it up once (15-30 minutes per platform), then schedule as much as each network's API allows.

Stop paying for features you already own! 🚀

Social Engine implements full MCP support for AI-powered social media automation. Visit [our official site](https://meowapps.com/social-engine) and check out [the docs](https://meowapps.com/social-engine/tutorial/) to get started.

[youtube https://www.youtube.com/watch?v=3a7uWxHyVdc]

== Core Modules ==

📅 **Smart Scheduling**
Visual calendar with drag-and-drop, per-account posting times, and intelligent queue management. Schedule weeks ahead or let AI handle it.

🤖 **AI-Powered Enhancement**
Built-in AI Post Enhancer rewrites content naturally, suggests hashtags, and maintains your brand voice. Works with AI Engine for advanced features.

🌍 **Multi-Language Support**
Full Polylang and WPML integration. Filter by language, auto-schedule per locale, maintain tone across translations.

🧠 **Intelligence Features**
Full MCP support means AI assistants like ChatGPT or Claude can schedule posts, manage your queue, and create content, all through conversation.

== 📅 Smart Scheduling ==

Control when and how your content reaches social networks.

**Calendar View:**

* Beautiful drag-and-drop interface
* Month, week, or list view
* Color-coded by platform
* Quick post editing
* Bulk operations

**Auto-Scheduling:**

* Automatically post new WordPress content
* Filter by post type, tag, or language
* Customizable templates with variables
* Featured image support
* Smart timing based on your schedule

**Queue Management:**

* Per-account default posting times
* Multiple time slots per day
* Smart slot detection (avoids conflicts)
* Draft workflow for review
* Locked dates to prevent scheduling

== 🤖 AI-Powered Enhancement ==

Let AI perfect your social content before it goes live.

**Post Enhancer:**

* Rewrites content naturally for each platform
* Suggests relevant hashtags
* Maintains your brand voice and language
* Quick Test mode to preview changes
* Works with all supported languages

**AI Vision (requires AI Engine):**

* Analyzes images and suggests captions
* Describes product photos automatically
* Creates alt text for accessibility
* Multi-image gallery support

== 🌍 Multi-Language Support ==

Perfect for multilingual sites using Polylang or WPML.

**Features:**

* Filter posts by language in calendar
* Auto-schedule only specific languages
* AI Enhancer respects original language
* Template variables work per locale
* Separate queues per language

== 🧠 Intelligence Features ==

Social Engine has full MCP (Model Context Protocol) support, so AI assistants can manage your entire social media workflow through conversation.

**What AI Can Do:**

* "Schedule my latest post to Twitter tomorrow at 3pm"
* "Show me what's in the queue for next week"
* "Rewrite this post for Instagram and add hashtags"
* "Delete all draft posts older than 30 days"
* "Publish this content to all my accounts now"
* "Create 5 posts from my recent articles"

**Setup Guide:**

Check the [MCP documentation](https://ai.thehiddendocs.com/mcp/) to connect ChatGPT or Claude to your WordPress site. Social Engine's tools will appear automatically alongside AI Engine's core features.

**Automation Examples:**

* Daily content generation from blog posts
* Automated hashtag research
* Bulk post creation from content calendar
* Smart scheduling based on engagement patterns
* Multi-platform content adaptation

== 🔌 Platform Support ==

Direct connections to major social networks.

**Supported Platforms:**

* **X (Twitter):** Text, images, polls (via API v2)
* **Facebook:** Posts, images, links with previews
* **Instagram:** Images, galleries, captions
* **LinkedIn:** Professional content, images
* **Pinterest:** Pins with images and descriptions
* **Mastodon:** Federated network support

**Connection Method:**

Unlike third-party schedulers, Social Engine uses your own app credentials. This means:

* No data sharing with intermediaries
* No extra limits from a scheduling service (each network's own API limits still apply)
* No scheduling service in the middle that could shut down or change its pricing
* Full API feature support
* Complete privacy

Setup takes 15-30 minutes per platform (one-time). Each network can still change its own API rules or pricing: Social Engine has no control over that.

== Pro Features ==

* Pinterest Support
* LinkedIn Support
* Revive Posts (auto-repost old content)
* Draft Workflow
* Priority Support

== Source Code ==

The admin interface is written in React and shipped as two webpack bundles: `app/index.js` (Social Engine itself) and `app/vendor.js` (React libraries and NekoUI, the component library shared by the Meow Apps plugins). Their readable source is public:

* Social Engine: [github.com/jordymeow/social-engine](https://github.com/jordymeow/social-engine). The interface is in `app/js`, the shared admin screens in `common/js`.
* NekoUI: [github.com/jordymeow/neko-ui](https://github.com/jordymeow/neko-ui).

To build the bundles, clone both repositories side by side (`social-engine` and `neko-ui` in the same folder), run `pnpm install` in each, then `pnpm build` in `social-engine`. `pnpm dev` rebuilds on every change.

== External Services ==

Social Engine publishes your posts to the social networks you connect, with the app credentials you create on each of them. Nothing is sent before you connect a network, and nothing goes through Meow Apps servers.

* **X**: the text and images of each post are sent to the X API (api.twitter.com, upload.twitter.com) when it is published, and its public statistics are read when you open a published post. [Terms](https://x.com/en/tos), [Privacy](https://x.com/en/privacy).
* **Facebook and Instagram**: the text, links and images of each post are sent to the Meta Graph API (graph.facebook.com) when it is published. [Terms](https://www.facebook.com/terms.php), [Privacy](https://www.facebook.com/privacy/policy/).
* **Mastodon**: the text and images of each post are sent to the Mastodon instance you set up, under that instance's own terms and privacy policy.

== Installation ==

1. Upload `social-engine` to `/wp-content/plugins/`
2. Activate through the 'Plugins' menu
3. Visit Social Engine in your admin menu
4. Connect your first social network (follow the setup wizard)
5. Start scheduling! 🚀

For AI features, install [AI Engine](https://wordpress.org/plugins/ai-engine/).

For MCP support, follow the [MCP setup guide](https://ai.thehiddendocs.com/mcp/).

== Frequently Asked Questions ==

= How is this different from Buffer or Hootsuite? =

Social Engine runs on YOUR WordPress site, not on external servers. You connect directly to social networks using your own app credentials. This means:

* No monthly subscription fees
* Your data stays private on your server
* No rate limits from third-party services
* No scheduling service in the middle that could shut down or change its pricing

The tradeoff: initial setup takes 15-30 minutes per platform. After that, you're completely independent.

= Do I need technical skills to set this up? =

The setup is detailed but straightforward. You'll need to:

1. Create a developer account on each platform (free)
2. Register an "app" (just filling out forms)
3. Copy API credentials into Social Engine
4. Authenticate once

We provide [step-by-step tutorials](https://meowapps.com/social-engine/tutorial/) with screenshots for each platform.

= Can I schedule to multiple accounts on the same platform? =

Yes! Connect multiple Twitter accounts, Facebook pages, Instagram profiles, etc. Each gets its own queue and posting times.

= How does the AI Post Enhancer work? =

The AI Enhancer (requires AI Engine) rewrites your content to be more engaging while maintaining your voice. It:

* Adapts tone for each platform
* Suggests relevant hashtags
* Keeps your original language
* Works with images (vision AI)
* Provides Quick Test mode to preview changes

= Does this work with Polylang or WPML? =

Yes! Social Engine has full multilingual support:

* Filter calendar by language
* Auto-schedule only specific languages
* AI respects original language in enhancements
* Separate queues per language

= What's MCP and why should I care? =

MCP (Model Context Protocol) lets AI assistants like ChatGPT or Claude manage your social media through conversation. Instead of clicking through the UI, you can say:

"Schedule my latest 5 posts to Twitter, one per day at 2pm"
"Show me what's queued for next week"
"Rewrite this for Instagram with hashtags"

It's like having a social media manager you can talk to naturally.

= Can I import content from Buffer or Hootsuite? =

Not directly, but you can:

1. Export your scheduled posts from the other service
2. Use Social Engine's template system to recreate them
3. Or use AI Engine with MCP to bulk-create posts from your content

= Is my social media data secure? =

Yes. Everything runs on your WordPress server:

* API credentials stored in your database
* No data sent to external scheduling services
* Direct connections to social networks
* You control backups and security

= What happens if I stop using WordPress? =

Your social media accounts remain connected through your app credentials. You can:

* Use those same credentials with other tools
* Keep scheduling manually through each platform
* Export your content before migrating

The connections use your own app credentials, so they stay yours.

== Changelog ==

= 0.9.8 (2026/11/27) =
* Fix: Security: Service secrets and tokens are no longer exposed to users who cannot manage the plugin settings.
* Fix: Security: Stricter permission checks on the REST API endpoints.
* Fix: Security: Debug log files are now protected from direct access.
* Update: Google Fonts are no longer loaded in the admin.
* Update: Restored the plugin's original name and tags on WordPress.org.

= 0.9.7 (2026/11/27) =
* Add: Smart reschedule that moves selected posts into the next free posting slots.
* Add: Sidebar panel on failed posts showing the error, with a Retry button.
* Add: Timeline view on the dashboard showing published, failed and upcoming posts together, with a status filter and a jump to the next post.
* Add: Link to each published X post, saved when the post is published.
* Update: Reordered the header with Dashboard, Revive Posts with a wand icon, then Tutorial and Settings as icons.
* Update: Failed posts are now fully red in the calendar, with the photo removed from their cards.
* Update: Redesigned the calendar cards with a network-colored stripe on the left instead of the band at the bottom.
* Update: Post status is now shown as a pill in the sidebar header, and published posts have their actions available.
* Update: Statistics Refresh is now a small icon, and the sidebar action buttons are aligned.
* Update: Cleaned up the multi-selection actions in the sidebar.
* Update: Posts on past days can now be clicked in the calendar, so failed posts can be opened.
* Update: Synced the shared library with a clearer Health check for stuck scheduled tasks and license errors.
* Update: New plugin title, tags and short description on the WordPress.org listing.
* Fix: X statistics now work with the v2 API.
* Fix: Rescheduled posts stay in view instead of disappearing.
* Fix: Posts with an unknown error no longer repeat Failed.
* Fix: Blank periods no longer appear in the dashboard view.
* Fix: Header, settings and calendar text spacing.
* 🎵 Discuss with others about Social Engine on [the Discord](https://discord.gg/bHDGh38).
* 🌴 Keep us motivated with [a little review here](https://wordpress.org/support/plugin/social-engine/reviews/). Thank you!
* 🥰 If you want to help us, check our [Patreon](https://www.patreon.com/meowapps). Thank you!

= 0.9.6 (2026/11/10) =
* Add: AI Engine shown as an On / Off switch in the settings, with a download icon to install it when missing.
* Update: Hovering the AI Engine switch shows its default models with their friendly names, and clicking it opens the AI Engine dashboard.
* Update: Synced the Meow Apps common library.

= 0.9.5 (2026/11/03) =
* Add: Preview and a quick draft setting in the reworked Revive modal.
* Update: New Meow Apps dashboard from the latest shared common code.
* Fix: Show the real error returned by the network when a social post fails to publish.
* Fix: Failed posts no longer block the options from loading.

= 0.9.4 (2026/10/25) =
* Add: Link to the live post on the queue card for published LinkedIn posts.
* Update: Both the Dashboard and Settings pages now share the same header, with Settings moved to a wrench icon.
* Update: The header shows your installed version along with the latest available one, and warns about available updates when a license has expired.
* Update: The calendar label now shows the full week range.
* Fix: The Next button no longer skips a month when viewing the end of a month.

= 0.9.3 (2026/09/26) =
* Add: Bulk delete for social posts in any status.
* Add: Revive now supports drafts and bulk reviving by network.
* Update: Refreshed the Meow Apps dashboard screen.
* Update: The license screen now explains the exact reason a license check failed instead of showing a generic error.
* Fix: The admin no longer hangs when the server cannot reach the license server.
* Fix: Various small fixes and typos in the settings and dashboard screens.
* 🎵 Discuss with others about Social Engine on [the Discord](https://discord.gg/bHDGh38).
* 🌴 Keep us motivated with [a little review here](https://wordpress.org/support/plugin/social-engine/reviews/). Thank you!
* 🥰 If you want to help us, check our [Patreon](https://www.patreon.com/meowapps). Thank you!

= 0.9.2 (2026/08/17) =
* Add: Option to automatically embed links in posts.
* Update: Reworked the Meow Apps dashboard with a plugin board and AI-powered site analysis.
* Update: Minimum required PHP version is now 8.1.
* Fix: Build issue after merge.

= 0.9.1 (2026/07/30) =
* Update: Auto-scheduling now supports multiple schedule settings.
* Add: Text labels on header buttons.
* Fix: Permission checks and post type validation for the publish now endpoint.
* Fix: MCP delete tool is now restricted to social posts only.

= 0.9.0 (2026/06/26) =
* Fix: X/Twitter posts being published twice.
* 🎵 Discuss with others about Social Engine on [the Discord](https://discord.gg/bHDGh38).
* 🌴 Keep us motivated with [a little review here](https://wordpress.org/support/plugin/social-engine/reviews/). Thank you!
* 🥰 If you want to help us, check our [Patreon](https://www.patreon.com/meowapps). Thank you!

= 0.8.9 (2026/04/25) =
* Add: Hashtags manager.

= 0.8.8 (2026/04/15) =
* Add: Embedded link support for Pinterest.

= 0.8.7 (2026/03/10) =
* Fix: Resolve an issue where NekoBlock logs were not working correctly, ensuring logging now functions as expected.

= 0.8.6 (2026/02/25) =
* Add: Experimental LinkedIn Community Management.
* Add: Additional API headers for LinkedIn.
* Update: Social network buttons now use each network’s brand color.
* Update: Improved multisite compatibility.
* 🎵 Discuss with others about Social Engine on [the Discord](https://discord.gg/bHDGh38).
* 🌴 Keep us motivated with [a little review here](https://wordpress.org/support/plugin/social-engine/reviews/). Thank you!
* 🥰 If you want to help us, check our [Patreon](https://www.patreon.com/meowapps). Thank you!

= 0.8.5 (2026/01/27) =
* Fix: Clear outdated error messages once posts are successfully published to avoid confusion.
* Add: Include image ALT text when sharing to X and Mastodon for better accessibility and context.

= 0.8.4 (2025/12/16) =
* Fix: Resolve issues in the Settings.

= 0.8.3 (2025/12/03) =
* Update: Moved the dashboard from the Media menu to the Posts menu.
* Update: Refreshed and improved various labels.
* Update: Integrated the latest MeowKit.
* 🎵 Discuss with others about Social Engine on [the Discord](https://discord.gg/bHDGh38).
* 🌴 Keep us motivated with [a little review here](https://wordpress.org/support/plugin/social-engine/reviews/). Thank you!
* 🥰 If you want to help us, check our [Patreon](https://www.patreon.com/meowapps). Thank you!

= 0.8.2 (2025/11/13) =
* Add: MCP support, now everything is possible! 🥳

= 0.8.0 (2025/10/14) =
* Fix: Hotfix for language filtering issue in the Revive Posts feature
* Add: Post Enhancer to refine posts with AI (Enhance button in editor and Revive Posts).
* Add: Quick Test feature to facilitate easy template and Post Enhancer testing.
* Add: Language filtering support for Polylang and WPML in Auto-Schedule and Revive Posts.
* Update: Redesigned Settings and Dashboard UIs with improved social network cards.
* Fix: Template Text saving bug that prevented custom templates from being stored.
* Fix: Hotfix for "Everyday" Posting Times by moving logic to server-side.
* Fix: HTML entities issue in template variables.
* Fix: Revive feature now correctly associates SNS accounts, selects appropriate scheduling times, and excludes Nav Items as Post Types.
* Fix: Resolved issue where Template Text was not saving correctly.

= 0.7.9 (2025/09/29) =
* Update: Replaced facebook/graph_sdk with nickdnk/graph_sdk to improve SSL certificate validation.
* Fix: Various stability improvements and bug fixes.

= 0.7.7 (2025/08/27) =
* Fix: Resolved overlapping modals issue.
* Fix: Ensured at least one service is selected before allowing a post to be published.
* Fix: Display actual AI Engine errors for easier troubleshooting.
* Update: Refactored Instagram image count handling for improved accuracy.
* Update: Instagram upload now checks image dimensions and automatically crops images if necessary.
* Update: Reworked AI Suggestions feature to support both vision and text.
* Fix: Improved error handling by displaying errors in the dashboard.

= 0.7.6 (2025/07/23) =
* Update: Refactored Dashboard and Context to fetch social posts per page with no fixed limit.
* Fix: Resolved issue where schedule time modal appeared behind the post modal.
* Add: Introduced a global $mwse object for the Public API.
* Update: Refreshed common code for better performance.

= 0.7.5 (2025/05/01) =
* Fix: Improved the display of the Create Social Posts modal for a better user experience.
* Add: Added support for post tags in the Auto Schedule settings.
* Fix: Refactored CreateSocialPostLink to prevent undefined errors and handle JSON parsing issues.

= 0.7.4 (2025/03/12) =
* Fix: Resolved an issue with the "Revive" feature.
* Update: Improved styles and messages for better visualization of deleted accounts.
* Add: Introduced a Post Type selection option for Auto Schedule.
* Fix: Implemented a fallback to URL for thumbnail retrieval when the path is unavailable.
* Add: Added support for logging to enhance debugging and monitoring.

= 0.7.3 (2024/12/22) =
* Add: Immediate post checks to ensure drafts are enabled and option labels update based on settings.
* Add: Remove All Posting Times button in PostTimeSelect.
* Fix: Improved error handling in Settings by refactoring optionError state.
* Fix: Formatting issues in the NekoButton component within CreatePostModal.
* Fix: Resolved code error for Pinterest posts.
* Add: Option to delete all drafts when a draft update error occurs.

= 0.7.2 (2024/11/04) =
* Add: Placeholders for templates.
* Fix: Minor UI improvements and bug fixes.

= 0.7.1 (2024/10/17) =
* Fix: Avoid missing the Featured Image when adding posts automatically.
* Fix: Publish immediately if there aren't any defaults in auto-schedule.
* Update: Various minor enhancements and fixes.

= 0.7.0 (2024/09/18) =
* Update: Schedule Posts for today if no defaults.
* Fix: Multiple fixes to avoid re-renders and request conflicts.
* Fix: Fixed empty template handling.

= 0.6.9 (2024/08/01) =
* Update: Template now works with Auto Schedule.
* Fix: Minor UI issues resolved.

= 0.6.8 (2024/07/07) =
* Add: Templates for Social Posts with variable support.

= 0.6.7 (2024/06/28) =
* Fix: Fixed the Create Social Post button.
* Fix: Fixed empty times for Default Schedules.
* Fix: Various other minor fixes.

= 0.6.6 (2024/06/21) =
* Fix: Minor stability improvements.

= 0.6.5 (2024/06/15) =
* Add: Bearer Token for API.
* Update: Code cleanup, UI enhancements, minor fixes.

= 0.6.4 (2024/05/24) =
* Fix: Removed PHP warnings.

= 0.6.3 (2024/02/02) =
* Add: Current file extension detail in Instagram post exceptions.
* Update: Modified Facebook embedded link handling.
* Fix: Improved error handling for LinkedIn user info.

= 0.6.2 (2024/01/20) =
* Fix: Handle AI Engine errors properly.
* Add: Public REST API (same pattern as AI Engine).
* Update: Enhancements for LinkedIn and UI.

= 0.6.1 (2024/01/03) =
* Fix: Undefined post_content warning resolved.

= 0.6.0 (2023/12/25) =
* Add: Support for Facebook preview link integration.
* Fix: Issue with content exceeding limits in social post creation modal.

= 0.5.9 (2023/11/29) =
* Add: "Create Social Post" for Custom Post Types.
* Fix: MediaSelector in "Create Social Post".
* Update: Link handling in posts with empty excerpts.

= 0.5.8 (2023/11/20) =
* Add: AI Vision support (requires AI Engine).
* Update: Enhanced the UI.

= 0.5.7 (2023/10/23) =
* Fix: Updated and corrected outdated modals' buttons.
* Add: Links to documentation for better user guidance.

= 0.5.6 (2023/10/10) =
* Fix: Fixed modals overlapping.
* Fix: LinkedIn stability improvements.
* Update: Various enhancements and tiny fixes.

= 0.5.5 (2023/09/12) =
* Add: New filter sclegn_post_data for extensibility.
* Fix: Calendar display and draggable functionality.
* Fix: LinkedIn Auth and Post handling.

= 0.5.4 (2023/04/30) =
* Fix: Twitter API v2 support.
* Update: Better handling of Twitter errors.
* Info: PHP 8.1.9 minimum is now required.

= 0.5.3 (2023/04/30) =
* Add: Blue badge support for Twitter.
* Add: Warnings when the content is too long.

= 0.5.2 (2023/03/28) =
* Add: Link to the URL for the Revive function.
* Add: New UI framework, lighter and better.

= 0.5.1 (2023/02/21) =
* Add: Create posts for multiple accounts simultaneously.

= 0.5.0 (2023/02/09) =
* Add: Support for Mastodon! First post on Mastodon made through Social Engine 🥳

= 0.4.9 (2023/02/08) =
* Add: Lighter version with optimized file structure.

= 0.4.8 (2023/02/04) =
* Add: Create Social Post directly from Posts/Pages list.

= 0.4.7 (2023/01/27) =
* Fix: Revive function gives better instructions and warnings.
* Fix: UI element z-index conflicts resolved.

= 0.4.6 (2023/01/14) =
* Fix: Long text overflow in placeholders.
* Fix: Character counter behavior.
* Fix: Common dashboard display issues.

= 0.4.5 (2022/12/26) =
* Fix: Calendar view for current day when hiding previous days.
* Fix: Various JavaScript fixes.

= 0.4.4 (2022/12/09) =
* Fix: Revive function now uses correct date from settings.

= 0.4.3 (2022/11/30) =
* Add: Find unused or unpublished images feature.

= 0.4.2 (2022/11/26) =
* Add: Support for WordPress 6.1.
* Update: Latest packages and dependencies.

= 0.4.1 (2022/09/27) =
* Add: Better error handling from social services.
* Update: Bigger lightbox for image preview.
* Add: Revive feature to auto-create posts from existing content.

= 0.4.0 (2022/09/06) =
* Update: Statistics data storage improved.

= 0.3.9 (2022/08/31) =
* Fix: Facebook statistics tracking.

= 0.3.8 (2022/08/22) =
* Add: Better logging, especially for Twitter.
* Fix: Editing similar content simultaneously.

= 0.3.7 (2022/08/04) =
* Fix: Better refresh of Published Social Posts.
* Update: More UI enhancements.

= 0.3.6 (2022/08/01) =
* Fix: Statistics display restored.
* Update: Many UI enhancements.

= 0.3.5 (2022/07/25) =
* Update: Significant UI improvements.

= 0.3.4 (2022/07/11) =
* Add: Auto-schedule option for blog posts.

= 0.3.3 (2022/07/04) =
* Add: Calendar view for scheduling.
* Update: Enhanced user interface.

= 0.3.2 (2022/06/23) =
* Update: Multiple UI fixes and improvements.

= 0.3.1 (2022/06/17) =
* Update: Removed + button, added "New Post" button in sidebar.
* Add: Modal for social post creation.

= 0.3.0 (2022/06/14) =
* Info: Major stability improvements and UI refinements.

= 0.2.9 (2022/05/17) =
* Add: Gallery Post support for Instagram.
* Add: Settings for Posting Times.
* Update: Improved post loading performance.
* Fix: Image upload and uploader issues.
* Add: Draft option (disabled by default).

= 0.2.8 (2022/05/03) =
* Fix: LinkedIn posting improvements.
* Fix: Character count per service accuracy.

= 0.2.7 (2022/04/21) =
* Fix: LinkedIn connection issues resolved.

= 0.2.6 (2022/02/21) =
* Add: More admin icons for clarity.

= 0.2.5 (2022/01/25) =
* Fix: Fresh builds with enhanced Neko UI framework.

= 0.2.4 (2022/01/25) =
* Add: UI improvements.
* Add: Sort posts ASC or DESC.

= 0.2.3 (2022/01/21) =
* Add: Many UI improvements.
* Add: Instagram support.

= 0.2.2 (2021/12/07) =
* Add: Locked dates feature.

= 0.2.1 (2021/12/03) =
* Update: Better icons and buttons.
* Add: Show content preview when posts are minimized.

= 0.2.0 (2021/11/22) =
* Info: Pro Version released.

= 0.1.9 (2021/11/02) =
* Fix: Numerous fixes and enhancements.

= 0.1.8 (2021/10/12) =
* Fix: Major bug fixes.
* Add: LinkedIn platform support.

= 0.1.7 (2021/09/14) =
* Info: First release.
