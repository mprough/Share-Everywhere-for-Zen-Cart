<?php
use Zencart\PluginSupport\ScriptedInstaller as ScriptedInstallBase;

if (!defined('IS_ADMIN_FLAG') || IS_ADMIN_FLAG !== true) {
    exit('Illegal access');
}

require_once dirname(__DIR__) . '/lib/ShareEverywhere.php';

class ScriptedInstaller extends ScriptedInstallBase
{
    protected function executeInstall(): bool
    {
        // Zen Cart 2.0.0 does not provide the later configuration helpers.
        if (!$this->hasSettings()) {
            zen_db_perform(TABLE_CONFIGURATION, [
                'configuration_key' => ShareEverywhere::KEY,
                'configuration_title' => 'Share Everywhere settings',
                'configuration_value' => json_encode(ShareEverywhere::defaults(), JSON_THROW_ON_ERROR),
                'configuration_description' => 'Managed through Catalog > Share Everywhere.',
                'configuration_group_id' => 0,
                'sort_order' => 0,
                'date_added' => 'now()',
            ]);
            if (!$this->hasSettings()) {
                return false;
            }
        }
        require_once dirname(__DIR__) . '/admin/includes/functions/extra_functions/share_everywhere_menu.php';
        share_everywhere_sync_catalog_menu();
        return true;
    }

    protected function executeUpgrade(...$args): bool
    {
        return $this->executeInstall();
    }

    protected function executeUninstall(): bool
    {
        if (!$this->executeInstallerSql("DELETE FROM " . TABLE_ADMIN_PAGES_TO_PROFILES . " WHERE page_key = 'catalogShareEverywhere'")) {
            return false;
        }
        zen_deregister_admin_pages(['catalogShareEverywhere']);
        return $this->executeInstallerSql("DELETE FROM " . TABLE_CONFIGURATION . " WHERE configuration_key = '" . ShareEverywhere::KEY . "'")
            && !$this->hasSettings();
    }

    private function hasSettings(): bool
    {
        global $db;
        $row = $db->Execute("SELECT configuration_id FROM " . TABLE_CONFIGURATION . " WHERE configuration_key = '" . ShareEverywhere::KEY . "'", 1);
        return !$row->EOF;
    }
}
