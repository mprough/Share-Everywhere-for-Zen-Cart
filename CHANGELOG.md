# Changelog

## 1.0.10 - 2026-12-23

- Keep the cursor and existing text in place when a full share title or custom label is edited. Preserve the rest of the field when pasting or replacing a selection.

## 1.0.9 - 2026-12-22

- Preserve quotes, angle brackets, ampersands and literal entity text across repeated saves.
- Count Unicode characters in the share title and custom labels, including newly added buttons.
- Support Zen Cart 2.0.0 installation without newer configuration helpers.
- Clear obsolete profile mappings on uninstall, set Library ID 3022 and add the forum link.

## 1.0.8 - 2026-12-21

- Add Zen Cart 2.0.2, 2.1.1 and 2.2.3 metadata, PHP 8.6 checks and catalog/zc_plugins packaging.
- Normalize escaped ampersands in labels and URLs before validating settings so repeated saves preserve query parameters.

## 1.0.6

- Prepare the free public package with updated compatibility, installation, and support documentation.
- Include a dedicated Douban destination icon drawn for the plugin.

## 1.0.5

- Add a share title toggle and monochrome, platform, or custom icon colors.
- Make the small, medium, and large presets change both the icon and button dimensions.

## 1.0.4

- Display the configured share title above the product-page controls when the layout uses a More button or has no disclosure button.

## 1.0.3

- Use the standard Zen Cart admin HTML head on the settings page to resolve the legacy-header warning.

## 1.0.2

- Repair the Catalog menu after Zen Cart loads its configuration, even when the previous version was loaded earlier in the upgrade request.

## 1.0.1

- Repair the Catalog menu registration on install and upgrade while preserving settings and admin profile assignments.

## 1.0.0

- Add product sharing, messaging, bookmarks, store profiles, and device tools.
- Add configurable desktop and mobile layouts, click and hover expansion, and per-button ordering and pinning.
- Add custom share URL templates and profile links with test links for a selected product.
