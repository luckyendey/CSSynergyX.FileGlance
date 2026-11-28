# SynergyX File Glance

A **page extension add-in** for Exact Synergy Enterprise that adds inline file viewing capabilities to attachment tables. This extension enhances the user experience by allowing users to preview documents directly within the Synergy interface without downloading them.

## Features

- **In-place File Preview**: View files directly in a modern modal overlay with Prev/Next attachment navigation, fullscreen toggle, and direct download
- **Multi-format Support**: Supports various file formats including:
  - **Images**: PNG, JPG, JPEG, GIF, BMP, WebP, SVG (with transparent checkerboard canvas)
  - **Documents**: DOCX (Word documents in a paper-on-canvas view)
  - **Spreadsheets & Data**: XLSX, XLS, CSV (tabbed sheet switcher with live row search/filter)
  - **PDFs**: PDF documents
  - **Text & Code**: TXT, LOG, JSON, XML, HTML, ASPX, CS, JS, CSS, SQL, YAML, CONFIG, MD (with built-in syntax highlighting and Markdown Preview / Source toggle)
  - **Media**: MP4, WebM, OGG (video) and MP3, WAV, M4A (audio)
- **Interactive Image Viewer**: 
  - Zoom in/out functionality (`Ctrl + Wheel` or floating pill toolbar)
  - Pan and drag to navigate large images
  - Fit to window, actual size (`100%`), double-click toggle, and 90° rotation
  - Keyboard shortcuts for navigation
- **Read-Only Row Support**: Automatically adds View buttons to attachment rows even when no Delete button is present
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
   - You should see **"View"** buttons next to the existing "Delete" buttons for each attachment
   ![The new "View" button](misc/images/img01.png)
   - Click a "View" button to test the file preview functionality

## Usage

Once installed, the extension automatically:

1. **Detects attachment tables** on WflRequest pages
2. **Adds "View" buttons** next to existing "Delete" buttons for each attachment
3. **Enables file preview** when users click the "View" button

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

### Building from Source

1. Clone the repository
2. Open `CSSynergyX.FileGlance.slnx` in Visual Studio and build in Release mode (or run `.\build-release.ps1` in PowerShell to sync `setup/` to `dist/`, build the DLL if MSBuild is available, and generate `dist/SynergyX-FileGlance-1.0.zip`)
3. Copy all folders under `setup` (or extract the release ZIP) to your Synergy web server

## Credits

This project uses the following open-source libraries:

- **[SheetJS](https://github.com/SheetJS/sheetjs)** - Community Edition for parsing and writing spreadsheet files
- **[docxjs](https://github.com/VolodymyrBaydalka/docxjs/)** - JavaScript library for rendering DOCX documents in the browser
- **[JSZip](https://github.com/Stuk/jszip)** - JavaScript library for creating, reading and editing ZIP files

We extend our gratitude to the maintainers and contributors of these excellent libraries that make this project possible.

## License

This project is licensed under the GNU General Public License v3.0 - see the [LICENSE.txt](LICENSE.txt) file for details.

## Support

This is an open-source project. For issues, feature requests, or contributions, please refer to the project repository.

## Version History

- **v1.0.0** (2025): Initial release
  - Basic file preview functionality
  - Support for images, DOCX, XLSX, and PDF files
  - Interactive image viewer with zoom and pan
  - Integration with Exact Synergy Enterprise

---

**Note**: This extension is designed specifically for Exact Synergy Enterprise and requires the appropriate Synergy environment to function properly.
