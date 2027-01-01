# SynergyX File Glance

A **page extension add-in** for Exact Synergy Enterprise that adds inline file viewing capabilities to attachment tables. This extension enhances the user experience by allowing users to preview documents directly within the Synergy interface without downloading them.

## Features

- **In-place File Preview**: View files directly in a modern modal overlay with Prev/Next attachment navigation, fullscreen toggle, and direct download
- **Multi-format Support**: Supports various file formats including:
  - **Images**: PNG, JPG, JPEG, GIF, BMP, WebP, SVG (with transparent checkerboard canvas)
  - **Documents**: DOCX (Word documents in a paper-on-canvas view)
  - **Spreadsheets & Data**: XLSX, XLS, CSV (tabbed sheet switcher with live row search/filter)
  - **PDFs**: PDF documents
  - **Text & Code**: TXT, LOG, JSON, XML, HTML, ASPX, CS, JS, TS, CSS, SQL, YAML, INI, CONFIG, SH, PS1, MD (powered by `highlight.js` with offline/CDN fallback, plus Markdown Preview / Source toggle with GFM tables)
  - **Media**: MP4, WebM, OGG (video) and MP3, WAV, M4A (audio)
- **Interactive Image Viewer**: 
  - Zoom in/out functionality (`Ctrl + Wheel` or floating pill toolbar)
  - Pan and drag to navigate large images
  - Fit to window, actual size (`100%`), double-click toggle, and 90° rotation
  - Keyboard shortcuts for navigation
- **Smart Action Buttons**: Adds a **View** button for previewable files and a **Download** button for unsupported formats (e.g. `.zip`), supporting 1-column and 2-column tables, read-only rows without Delete buttons, and automatically matching the Synergy host theme color
- **Responsive Design**: Modal header and viewer adapt cleanly to different screen sizes
- **Fallback Support**: Uses local `/docs/` resources with CDN fallbacks for reliability

## Installation

### Prerequisites
- Exact Synergy Enterprise 503 or later
- .NET Framework 4.7 or later
- Administrator access to the Synergy server

### Installation Steps

1. **Download the Extension:**
   - Download the latest release from the [releases page](https://github.com/luckyendey/CSSynergyX.FileGlance/releases)
   - Extract the downloaded ZIP file to a temporary folder

2. **Deploy Files:**
   - Copy all extracted folders (`bin`, `docs`, `xml`) to your Exact Synergy Enterprise installation directory:
     `C:\Exact Synergy Enterprise 503\`
   - The folders will automatically merge with existing directories

3. **Verify Installation:**
   - Open one of the workflow request with attachments
   - You should see **"View"** buttons next to the existing "Delete" buttons, and a **"Download"** button for files that cannot be previewed
   ![View and Download buttons in the attachment list](misc/images/img01.png)
   - Click a "View" button to test the file preview functionality
   ![A Word document open in the preview](misc/images/img02.png)

## Usage

Once installed, the extension automatically:

1. **Detects attachment tables** on WflRequest pages (1-column and 2-column layouts, including free attachment fields)
2. **Adds "View" or "Download" buttons** next to existing "Delete" buttons (and on read-only rows without Delete buttons), matching the active Synergy theme color
3. **Enables file preview** when users click "View", or direct download when users click "Download" on unsupported file types

### Keyboard Shortcuts
- `Escape`: Close the modal
- `←` / `→`: Switch to previous / next attachment
- `+` or `=`: Zoom in (image viewer)
- `-` or `_`: Zoom out (image viewer)
- `0`: Reset to actual size and 0° rotation (image viewer)
- `F`: Fit to window (image viewer)
- `R`: Rotate 90° clockwise (image viewer)
- `Double-click`: Toggle between Fit and 100% (image viewer)

## Browser Compatibility

- **Modern Browsers**: Chrome 60+, Firefox 55+, Safari 12+, Edge 79+
- **Features Used**: ES5 JavaScript, CSS3, HTML5 Canvas
- **Fallbacks**: Graceful degradation for unsupported browsers

## Development

### Building & Packaging a Release

1. Clone the repository
2. Open `CSSynergyX.FileGlance.slnx` in Visual Studio and build in Release mode, **or** run `.\build-release.ps1` in PowerShell
3. `.\build-release.ps1` automatically:
   - Reads the version from `VERSION` (or `-Version <ver>` override)
   - Syncs `AssemblyVersion` / `AssemblyFileVersion` in `AssemblyInfo.cs`
   - Copies `setup/` assets (`docs/`, `xml/`) to `dist/`
   - Compiles the `Release` DLL with MSBuild (when available)
   - Packages `bin/`, `docs/`, and `xml/` into `dist/SynergyX-FileGlance-<version>.zip`
4. Extract the release ZIP (or copy `setup/` + compiled DLL) to your Synergy web server

## Credits

This project uses the following open-source libraries:

- **[SheetJS](https://github.com/SheetJS/sheetjs)** - Community Edition for parsing and writing spreadsheet files
- **[docxjs](https://github.com/VolodymyrBaydalka/docxjs/)** - JavaScript library for rendering DOCX documents in the browser
- **[JSZip](https://github.com/Stuk/jszip)** - JavaScript library for creating, reading and editing ZIP files
- **[highlight.js](https://github.com/highlightjs/highlight.js)** - Syntax highlighting for the web (BSD-3-Clause)

We extend our gratitude to the maintainers and contributors of these excellent libraries that make this project possible.

## License

This project is licensed under the GNU General Public License v3.0 - see the [LICENSE.txt](LICENSE.txt) file for details.

## Support

This is an open-source project. For issues, feature requests, or contributions, please refer to the project repository.

## Version History

- **v1.4** (2026): Smart file action buttons
  - View buttons for previewable files and Download buttons for unsupported formats, matching the Synergy theme color
  - Works across attachment table layouts and read-only rows

- **v1.3** (2026): Attachment button layout
  - View buttons no longer wrap, and attachment links and buttons are placed better

- **v1.2** (2026): UI/UX revamp & expanded format support
  - shadcn/ui-inspired modal dialog, Download-style View button, and read-only attachment row support
  - Prev/Next attachment navigation, fullscreen toggle, and direct Download button
  - Tabbed Excel/CSV viewer with live row search/filter
  - Syntax highlighting via `highlight.js` (with local `/docs/` bundle, CDN fallback, and built-in offline fallback) and Markdown Preview/Source toggle with GFM tables
  - Native audio/video player support and image rotation / double-click zoom toggle
  - Centralized `VERSION` file and automated `build-release.ps1` packaging

- **v1.1** (2025): Bug fix
  - Fixed drag to pan in the image viewer

- **v1.0.0** (2025): Initial release
  - Basic file preview functionality
  - Support for images, DOCX, XLSX, and PDF files
  - Interactive image viewer with zoom and pan
  - Integration with Exact Synergy Enterprise

---

**Note**: This extension is designed specifically for Exact Synergy Enterprise and requires the appropriate Synergy environment to function properly.
