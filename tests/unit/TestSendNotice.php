<?php
/**
 * Unit tests for the classic editor send notice
 */

use WP_Mock\Tools\TestCase;
use Yoast\PHPUnitPolyfills\Polyfills\AssertionRenames;

class Test_OneSignal_Send_Notice extends TestCase {
    use AssertionRenames;

    /**
     * Override setUpContentFiltering to fix PHPUnit 9.6 compatibility issue
     * WP_Mock 0.4.2 calls getAnnotations() which has compatibility issues with PHPUnit 9.6
     */
    protected function setUpContentFiltering() {
        return;
    }

    public function setUp(): void {
        parent::setUp();

        $GLOBALS['post'] = (object) array('ID' => 42);

        WP_Mock::userFunction('is_admin', array('return' => true));
        WP_Mock::userFunction('get_current_user_id', array('return' => 1));
        WP_Mock::userFunction('get_option')
            ->with('OneSignalWPSetting')
            ->andReturn(array('app_id' => 'app-1'));
        WP_Mock::userFunction('esc_html', array(
            'return' => function ($text) {
                return htmlspecialchars($text, ENT_QUOTES, 'UTF-8');
            },
        ));
        WP_Mock::userFunction('esc_attr', array(
            'return' => function ($text) {
                return htmlspecialchars($text, ENT_QUOTES, 'UTF-8');
            },
        ));
    }

    public function tearDown(): void {
        unset($GLOBALS['post']);
        parent::tearDown();
    }

    private function mock_screen($is_block_editor) {
        WP_Mock::userFunction('get_current_screen', array(
            'return' => new class($is_block_editor) {
                public $base = 'post';
                private $is_block_editor;

                public function __construct($is_block_editor) {
                    $this->is_block_editor = $is_block_editor;
                }

                public function is_block_editor() {
                    return $this->is_block_editor;
                }
            },
        ));
    }

    private function mock_notice($status, $detail) {
        WP_Mock::userFunction('get_transient')
            ->with('onesignal_send_notice_1_42')
            ->andReturn(array('status' => $status, 'detail' => $detail));
        WP_Mock::userFunction('delete_transient')
            ->once()
            ->with('onesignal_send_notice_1_42');
    }

    private function render_notice() {
        ob_start();
        onesignal_display_send_notice();
        return ob_get_clean();
    }

    public function test_error_notice_escapes_api_message() {
        $this->mock_screen(false);
        $this->mock_notice('error', '<script>alert(1)</script>');

        $output = $this->render_notice();

        $this->assertStringContainsString('notice-error', $output);
        $this->assertStringContainsString('Push notification failed to send: &lt;script&gt;alert(1)&lt;/script&gt;', $output);
        $this->assertStringNotContainsString('<script>', $output);
    }

    public function test_warning_notice_escapes_reason() {
        $this->mock_screen(false);
        $this->mock_notice('warning', '<script>alert(1)</script>');

        $output = $this->render_notice();

        $this->assertStringContainsString('notice-warning', $output);
        $this->assertStringContainsString('Push notification not sent: &lt;script&gt;alert(1)&lt;/script&gt;', $output);
        $this->assertStringNotContainsString('<script>', $output);
    }

    public function test_success_notice_links_to_dashboard() {
        $this->mock_screen(false);
        $this->mock_notice('success', 'notification-id');

        $output = $this->render_notice();

        $this->assertStringContainsString('notice-success', $output);
        $this->assertStringContainsString('Push notification sent successfully.', $output);
        $this->assertStringContainsString(
            '<a href="https://dashboard.onesignal.com/apps/app-1/push/notification-id" target="_blank" rel="noopener noreferrer">View the notification in the OneSignal Dashboard.</a>',
            $output
        );
    }

    public function test_block_editor_leaves_notice_for_ajax_handler() {
        $this->mock_screen(true);
        WP_Mock::userFunction('get_transient', array('times' => 0));

        $this->assertSame('', $this->render_notice());
    }
}
