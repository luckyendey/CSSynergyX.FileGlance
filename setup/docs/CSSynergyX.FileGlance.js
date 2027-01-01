(function (window, document) {
    // --- Configuration & state ---
    var CFG = {
        ids: {
            overlay: 'csfg-overlay',
            modal: 'csfg-modal',
            header: 'csfg-header',
            badge: 'csfg-badge',
            title: 'csfg-title',
            counter: 'csfg-counter',
            prev: 'csfg-prev',
            next: 'csfg-next',
            download: 'csfg-download',
            fullscreen: 'csfg-fullscreen',
            close: 'csfg-close',
            body: 'csfg-body',
            styles: 'csfg-styles'
        },
        z: {
            overlay: 2147483000,
            modal: 2147483001,
            toolbar: 2147483002
        },
        cdn: {
            jszip: 'https://unpkg.com/jszip/dist/jszip.min.js',
            docxjs: 'https://unpkg.com/docx-preview@0.3.6/dist/docx-preview.min.js',
            xlsx: 'https://unpkg.com/xlsx@0.18.5/dist/xlsx.full.min.js',
            hljs: 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/highlight.min.js',
            hljsCss: 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/styles/github.min.css'
        }
    };

    var currentViewer = null; // { kind: 'image'|'docx'|'xlsx'|'pdf', onKey?, dispose? }
    var lastFocused = null;
    var activePlaylist = []; // [{ url, downloadUrl, name }]
    var activeIndex = -1;
    var currentDownloadUrl = '';
    var isFullscreen = false;

    // --- SVG Icons ---
    var ICONS = {
        eye: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
        prev: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
        next: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
        download: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
        fullscreen: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
        close: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
        rotate: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>'
    };

    // --- Helpers to create the modal viewer ---
    function ensureStyles() {
        if (document.getElementById(CFG.ids.styles)) return;
        var style = document.createElement('style');
        style.id = CFG.ids.styles;
        style.type = 'text/css';
        style.textContent = [
            '@keyframes csfgFadeIn{from{opacity:0}to{opacity:1}}',
            '@keyframes csfgModalIn{from{opacity:0;transform:translate(-50%,8px) scale(.985)}to{opacity:1;transform:translate(-50%,0) scale(1)}}',
            '@keyframes csfgSpin{to{transform:rotate(360deg)}}',
            /* Global SVG stroke guard against Synergy host CSS */
            '.csfg-view-btn svg,.csfg-view-btn svg *,.csfg-hbtn svg,.csfg-hbtn svg *,#' + CFG.ids.close + ' svg,#' + CFG.ids.close + ' svg *,.csfg-zoom-toolbar svg,.csfg-zoom-toolbar svg *{fill:none !important;}',
            /* Table View / Download button - matches Download button style & host main color */
            '.csfg-view-btn{display:inline-flex !important;align-items:center;justify-content:center;gap:4px;margin-right:6px !important;height:21px !important;padding:0 7px !important;border-radius:6px !important;border:1px solid #e4e4e7 !important;background:#fff !important;color:var(--csfg-accent,#0369a1) !important;font:500 11px/1 system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif !important;box-shadow:0 1px 2px 0 rgba(0,0,0,.04) !important;cursor:pointer;vertical-align:middle;white-space:nowrap;transition:background .15s,border-color .15s,color .15s;}',
            '.csfg-view-btn:hover{background:#f4f4f5 !important;border-color:#d4d4d8 !important;color:var(--csfg-accent,#0369a1) !important;}',
            '.csfg-view-btn:focus-visible{outline:2px solid var(--csfg-accent,#0369a1);outline-offset:2px;}',
            '.csfg-view-btn svg{flex-shrink:0;width:12px;height:12px;color:inherit;stroke:currentColor;}',
            /* Overlay & Modal - shadcn/ui Dialog */
            '#' + CFG.ids.overlay + '{position:fixed;inset:0;background:rgba(9,9,11,.55);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);z-index:' + CFG.z.overlay + ';display:none;animation:csfgFadeIn .16s ease-out;}',
            '#' + CFG.ids.modal + '{position:fixed;top:4%;left:50%;transform:translateX(-50%);width:90vw;max-width:1280px;height:92vh;background:#fff;border:1px solid #e4e4e7;border-radius:10px;box-shadow:0 10px 15px -3px rgba(0,0,0,.1),0 4px 6px -4px rgba(0,0,0,.1);z-index:' + CFG.z.modal + ';display:none;overflow:hidden;flex-direction:column;animation:csfgModalIn .18s cubic-bezier(.16,1,.3,1);}',
            '#' + CFG.ids.modal + '.csfg-fullscreen{top:0;left:0;transform:none;width:100vw;max-width:none;height:100vh;border-radius:0;border:none;animation:none;}',
            /* Header */
            '#' + CFG.ids.header + '{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 16px;border-bottom:1px solid #e4e4e7;background:#fff;flex-shrink:0;min-height:48px;box-sizing:border-box;}',
            '.csfg-header-left{display:flex;align-items:center;gap:10px;min-width:0;flex:1;}',
            '#' + CFG.ids.badge + '{padding:2px 8px;border-radius:6px;border:1px solid #e4e4e7;font:600 11px/1.4 system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;text-transform:uppercase;letter-spacing:.03em;flex-shrink:0;background:#f4f4f5;color:#18181b;}',
            '#' + CFG.ids.badge + '[data-kind="image"]{background:#f0fdf4;border-color:#bbf7d0;color:#15803d;}',
            '#' + CFG.ids.badge + '[data-kind="xlsx"]{background:#ecfdf5;border-color:#a7f3d0;color:#047857;}',
            '#' + CFG.ids.badge + '[data-kind="docx"]{background:#eff6ff;border-color:#bfdbfe;color:#1d4ed8;}',
            '#' + CFG.ids.badge + '[data-kind="pdf"]{background:#fff1f2;border-color:#fecdd3;color:#be123c;}',
            '#' + CFG.ids.badge + '[data-kind="text"]{background:#f4f4f5;border-color:#d4d4d8;color:#3f3f46;}',
            '#' + CFG.ids.badge + '[data-kind="media"]{background:#faf5ff;border-color:#e9d5ff;color:#7e22ce;}',
            '#' + CFG.ids.title + '{font:600 14px/1.4 system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#09090b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.01em;}',
            '#' + CFG.ids.counter + '{font:500 12px/1 system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#71717a;flex-shrink:0;}',
            '.csfg-header-actions{display:flex;align-items:center;gap:6px;flex-shrink:0;}',
            '.csfg-hbtn{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:30px;padding:0 10px;border-radius:6px;border:1px solid #e4e4e7;background:#fff;color:#09090b;font:500 12px/1 system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;box-shadow:0 1px 2px 0 rgba(0,0,0,.04);cursor:pointer;text-decoration:none;transition:background .15s,border-color .15s;}',
            '.csfg-hbtn:hover{background:#f4f4f5;border-color:#d4d4d8;}',
            '.csfg-hbtn:disabled{opacity:.4;cursor:default;}',
            '.csfg-hsep{width:1px;height:18px;background:#e4e4e7;margin:0 2px;}',
            '#' + CFG.ids.close + '{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;padding:0;background:transparent;color:#71717a;border:none;border-radius:6px;cursor:pointer;transition:background .15s,color .15s;}',
            '#' + CFG.ids.close + ':hover{background:#f4f4f5;color:#09090b;}',
            /* Body */
            '#' + CFG.ids.body + '{position:relative;flex:1;background:#fff;overflow:auto;padding:0;min-height:0;}',
            '#' + CFG.ids.body + ' .csfg-center{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;height:100%;padding:24px;box-sizing:border-box;color:#71717a;font:14px system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;text-align:center;}',
            '.csfg-spinner{width:26px;height:26px;border:2.5px solid #e4e4e7;border-top-color:#18181b;border-radius:50%;animation:csfgSpin .75s linear infinite;}',
            '#' + CFG.ids.body + ' iframe{border:0;width:100%;height:100%;display:block;}',
            /* Image viewer */
            '#' + CFG.ids.body + ' .csfg-imgwrap{position:relative;width:100%;height:100%;overflow:auto;background-color:#fafafa;background-image:linear-gradient(45deg,rgba(113,113,122,.1) 25%,transparent 25%),linear-gradient(-45deg,rgba(113,113,122,.1) 25%,transparent 25%),linear-gradient(45deg,transparent 75%,rgba(113,113,122,.1) 75%),linear-gradient(-45deg,transparent 75%,rgba(113,113,122,.1) 75%);background-size:20px 20px;background-position:0 0,0 10px,10px -10px,-10px 0;}',
            '#' + CFG.ids.body + ' .csfg-imgwrap img{max-width:none;display:block;margin:0;position:absolute;top:0;left:0;transition:transform .15s ease-out;box-shadow:0 4px 20px rgba(9,9,11,.1);}',
            '#' + CFG.ids.body + ' .csfg-zoom-toolbar{position:absolute;bottom:16px;left:50%;transform:translateX(-50%);background:rgba(255,255,255,.95);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid #e4e4e7;border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,.08);padding:4px;display:flex;gap:2px;z-index:' + CFG.z.toolbar + ';align-items:center;pointer-events:auto;}',
            '#' + CFG.ids.body + ' .csfg-zoom-toolbar button{display:inline-flex;align-items:center;justify-content:center;gap:4px;background:transparent;border:none;border-radius:6px;padding:5px 9px;font:500 12px/1 system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;cursor:pointer;color:#09090b;transition:background .15s;}',
            '#' + CFG.ids.body + ' .csfg-zoom-toolbar button:hover{background:#f4f4f5;}',
            '#' + CFG.ids.body + ' .csfg-zoom-label{min-width:46px;text-align:center;font:500 12px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#52525b;}',
            '#' + CFG.ids.body + ' .csfg-zoom-sep{width:1px;height:16px;background:#e4e4e7;margin:0 3px;}',
            '#' + CFG.ids.body + ' .csfg-imgwrap.grab{cursor:grab;}',
            '#' + CFG.ids.body + ' .csfg-imgwrap.grabbing{cursor:grabbing;}',
            /* XLSX tabbed viewer - shadcn/ui Tabs + Search */
            '.csfg-xlsx-wrap{display:flex;flex-direction:column;height:100%;background:#fff;}',
            '.csfg-xlsx-tabs{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 12px;background:#fafafa;border-bottom:1px solid #e4e4e7;flex-shrink:0;}',
            '.csfg-xlsx-tablist{display:flex;align-items:center;gap:4px;overflow-x:auto;min-width:0;flex:1;}',
            '.csfg-xlsx-search{display:flex;align-items:center;gap:6px;flex-shrink:0;}',
            '.csfg-xlsx-input{height:28px;width:170px;padding:0 9px;border:1px solid #e4e4e7;border-radius:6px;background:#fff;color:#09090b;font:400 12px/1 system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;outline:none;transition:border-color .15s;}',
            '.csfg-xlsx-input:focus{border-color:#18181b;}',
            '.csfg-xlsx-count{font:500 11px/1 system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#71717a;white-space:nowrap;}',
            '.csfg-xlsx-tab{padding:5px 12px;border:none;background:transparent;color:#71717a;font:500 12px/1.3 system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;cursor:pointer;white-space:nowrap;border-radius:6px;transition:color .15s,background .15s;}',
            '.csfg-xlsx-tab:hover{color:#09090b;background:#f4f4f5;}',
            '.csfg-xlsx-tab.active{color:#09090b;background:#fff;box-shadow:0 1px 2px 0 rgba(0,0,0,.06);border:1px solid #e4e4e7;}',
            '.csfg-xlsx-grid{flex:1;overflow:auto;padding:0;}',
            '.csfg-xlsx-grid table{width:100%;border-collapse:collapse;font:12px/1.45 system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-variant-numeric:tabular-nums;color:#09090b;}',
            '.csfg-xlsx-grid td,.csfg-xlsx-grid th{padding:6px 10px;border:1px solid #e4e4e7;text-align:left;white-space:nowrap;}',
            '.csfg-xlsx-grid tr:first-child td,.csfg-xlsx-grid th{background:#fafafa;font-weight:600;color:#09090b;position:sticky;top:0;z-index:1;}',
            '.csfg-xlsx-grid tr:nth-child(even) td{background:#fafafa;}',
            /* DOCX paper canvas */
            '.csfg-docx-canvas{min-height:100%;background:#f4f4f5;padding:20px;box-sizing:border-box;}',
            '.csfg-docx-paper{max-width:900px;margin:0 auto;background:#fff;border:1px solid #e4e4e7;border-radius:8px;box-shadow:0 1px 3px 0 rgba(0,0,0,.06);padding:16px;overflow-x:auto;}',
            /* Text, Syntax Highlighting & Markdown viewer */
            '.csfg-text-wrap{display:flex;flex-direction:column;height:100%;background:#fafafa;}',
            '.csfg-text-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 14px;background:#fafafa;border-bottom:1px solid #e4e4e7;flex-shrink:0;}',
            '.csfg-seg{display:inline-flex;align-items:center;gap:2px;padding:3px;background:#f4f4f5;border:1px solid #e4e4e7;border-radius:7px;}',
            '.csfg-seg button{padding:4px 11px;border:none;border-radius:5px;background:transparent;color:#71717a;font:500 12px/1.2 system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;cursor:pointer;transition:color .15s,background .15s;}',
            '.csfg-seg button:hover{color:#09090b;}',
            '.csfg-seg button.active{background:#fff;color:#09090b;box-shadow:0 1px 2px rgba(0,0,0,.06);}',
            '.csfg-text-scroll{flex:1;overflow:auto;padding:16px;box-sizing:border-box;}',
            '.csfg-text-pre{max-width:1000px;margin:0 auto;padding:16px 20px;background:#fff;border:1px solid #e4e4e7;border-radius:8px;font:12.5px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#09090b;white-space:pre-wrap;word-break:break-word;overflow-x:auto;}',
            '.csfg-tok-key{color:#0369a1;font-weight:500;}',
            '.csfg-tok-str{color:#15803d;}',
            '.csfg-tok-num{color:#b45309;}',
            '.csfg-tok-bool{color:#7c3aed;font-weight:600;}',
            '.csfg-tok-cmt{color:#71717a;font-style:italic;}',
            '.csfg-tok-tag{color:#be123c;}',
            '.csfg-tok-attr{color:#0369a1;}',
            '.csfg-tok-err{color:#dc2626;font-weight:700;}',
            '.csfg-tok-warn{color:#d97706;font-weight:700;}',
            '.csfg-tok-info{color:#2563eb;font-weight:600;}',
            '.csfg-md-paper{max-width:860px;margin:0 auto;padding:24px 32px;background:#fff;border:1px solid #e4e4e7;border-radius:8px;box-shadow:0 1px 3px rgba(0,0,0,.05);font:14px/1.65 system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#09090b;}',
            '.csfg-md-paper h1{font-size:22px;font-weight:700;margin:0 0 12px;padding-bottom:6px;border-bottom:1px solid #e4e4e7;}',
            '.csfg-md-paper h2{font-size:18px;font-weight:600;margin:20px 0 8px;padding-bottom:4px;border-bottom:1px solid #f4f4f5;}',
            '.csfg-md-paper h3{font-size:15px;font-weight:600;margin:16px 0 6px;}',
            '.csfg-md-paper p{margin:0 0 12px;}',
            '.csfg-md-paper ul,.csfg-md-paper ol{margin:0 0 12px;padding-left:22px;}',
            '.csfg-md-paper li{margin:4px 0;}',
            '.csfg-md-paper blockquote{margin:0 0 12px;padding:6px 14px;border-left:3px solid #d4d4d8;background:#fafafa;color:#52525b;border-radius:0 6px 6px 0;}',
            '.csfg-md-paper code{padding:2px 5px;background:#f4f4f5;border:1px solid #e4e4e7;border-radius:4px;font:12.5px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;}',
            '.csfg-md-paper pre{margin:0 0 14px;padding:12px 14px;background:#fafafa;border:1px solid #e4e4e7;border-radius:6px;overflow-x:auto;}',
            '.csfg-md-paper pre code{padding:0;background:transparent;border:none;font:12.5px/1.55 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;}',
            '.csfg-md-paper hr{border:0;border-top:1px solid #e4e4e7;margin:18px 0;}',
            '.csfg-md-paper a{color:#0369a1;text-decoration:underline;}',
            '.csfg-md-paper table{width:100%;border-collapse:collapse;margin:0 0 14px;font-size:13px;overflow-x:auto;display:block;}',
            '.csfg-md-paper th,.csfg-md-paper td{padding:7px 12px;border:1px solid #e4e4e7;text-align:left;}',
            '.csfg-md-paper th{background:#fafafa;font-weight:600;color:#09090b;}',
            '.csfg-md-paper tr:nth-child(even) td{background:#fafafa;}',
            /* Media viewer */
            '.csfg-media-wrap{display:flex;align-items:center;justify-content:center;height:100%;padding:20px;box-sizing:border-box;background:#09090b;}',
            '.csfg-media-wrap.csfg-audio{background:#fafafa;}',
            '.csfg-media-wrap video{max-width:100%;max-height:100%;border-radius:8px;outline:none;box-shadow:0 10px 30px rgba(0,0,0,.35);}',
            '.csfg-media-wrap audio{width:100%;max-width:460px;outline:none;}',
            /* Responsive header */
            '@media (max-width:640px){#' + CFG.ids.header + '{padding:8px 10px;gap:8px;}#' + CFG.ids.download + ' span{display:none;}.csfg-hbtn{padding:0 8px;}.csfg-xlsx-input{width:120px;}}'
        ].join('\n');
        document.head.appendChild(style);
    }

    function makeHeaderBtn(id, html, title, onclick) {
        var b = document.createElement('button');
        b.type = 'button';
        b.id = id;
        b.className = 'csfg-hbtn';
        b.innerHTML = html;
        if (title) b.title = title;
        b.onclick = onclick;
        return b;
    }

    function ensureModal() {
        ensureStyles();
        var overlay = document.getElementById(CFG.ids.overlay);
        var modal = document.getElementById(CFG.ids.modal);
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = CFG.ids.overlay;
            overlay.onclick = hideModal;
            document.body.appendChild(overlay);
        }
        if (!modal) {
            modal = document.createElement('div');
            modal.id = CFG.ids.modal;
            modal.setAttribute('role', 'dialog');
            modal.setAttribute('aria-modal', 'true');

            var header = document.createElement('div');
            header.id = CFG.ids.header;

            var left = document.createElement('div');
            left.className = 'csfg-header-left';
            var badge = document.createElement('span');
            badge.id = CFG.ids.badge;
            var title = document.createElement('div');
            title.id = CFG.ids.title;
            var counter = document.createElement('span');
            counter.id = CFG.ids.counter;
            left.appendChild(badge);
            left.appendChild(title);
            left.appendChild(counter);

            var actions = document.createElement('div');
            actions.className = 'csfg-header-actions';

            var prevBtn = makeHeaderBtn(CFG.ids.prev, ICONS.prev, 'Previous attachment (Left Arrow)', function () { stepPlaylist(-1); });
            var nextBtn = makeHeaderBtn(CFG.ids.next, ICONS.next, 'Next attachment (Right Arrow)', function () { stepPlaylist(1); });
            var sep = document.createElement('div');
            sep.className = 'csfg-hsep';

            var dlLink = document.createElement('a');
            dlLink.id = CFG.ids.download;
            dlLink.className = 'csfg-hbtn';
            dlLink.innerHTML = ICONS.download + '<span>Download</span>';
            dlLink.title = 'Download file';
            dlLink.setAttribute('download', '');

            var fsBtn = makeHeaderBtn(CFG.ids.fullscreen, ICONS.fullscreen, 'Toggle fullscreen', toggleFullscreen);
            var closeBtn = document.createElement('button');
            closeBtn.type = 'button';
            closeBtn.id = CFG.ids.close;
            closeBtn.innerHTML = ICONS.close;
            closeBtn.title = 'Close (Esc)';
            closeBtn.setAttribute('aria-label', 'Close');
            closeBtn.onclick = hideModal;

            actions.appendChild(prevBtn);
            actions.appendChild(nextBtn);
            actions.appendChild(sep);
            actions.appendChild(dlLink);
            actions.appendChild(fsBtn);
            actions.appendChild(closeBtn);

            header.appendChild(left);
            header.appendChild(actions);

            var body = document.createElement('div');
            body.id = CFG.ids.body;
            body.innerHTML = '<div class="csfg-center"><div class="csfg-spinner"></div><div>Loading preview...</div></div>';

            modal.appendChild(header);
            modal.appendChild(body);
            document.body.appendChild(modal);
        }
        return modal;
    }

    function toggleFullscreen() {
        var modal = document.getElementById(CFG.ids.modal);
        if (!modal) return;
        isFullscreen = !isFullscreen;
        if (isFullscreen) modal.classList.add('csfg-fullscreen');
        else modal.classList.remove('csfg-fullscreen');
        window.dispatchEvent(new Event('resize'));
    }

    function stepPlaylist(delta) {
        if (!activePlaylist || activePlaylist.length <= 1 || activeIndex < 0) return;
        var nextIdx = (activeIndex + delta + activePlaylist.length) % activePlaylist.length;
        var item = activePlaylist[nextIdx];
        if (item) viewFile(item.url, item.name, nextIdx, item.downloadUrl);
    }

    // Synergy has its own shortcuts, such as Esc to close the request. Keys used by the preview must not reach them.
    function consumeKey(e) {
        e.preventDefault();
        e.stopImmediatePropagation();
    }

    function onEscapeKeyUp(e) {
        if (e.key !== 'Escape') return;
        consumeKey(e);
        window.removeEventListener('keyup', onEscapeKeyUp, true);
    }

    function onGlobalKey(e) {
        if (e.key === 'Escape') {
            consumeKey(e);
            window.addEventListener('keyup', onEscapeKeyUp, true);
            hideModal();
            return;
        }
        if (e.key === 'ArrowLeft' && activePlaylist.length > 1) { stepPlaylist(-1); consumeKey(e); return; }
        if (e.key === 'ArrowRight' && activePlaylist.length > 1) { stepPlaylist(1); consumeKey(e); return; }
        if (!currentViewer || !currentViewer.onKey) return;
        currentViewer.onKey(e);
    }

    function badgeKindForExt(ext) {
        if (imageExts[ext]) return 'image';
        if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') return 'xlsx';
        if (ext === 'docx') return 'docx';
        if (ext === 'pdf') return 'pdf';
        if (textExts[ext]) return 'text';
        if (videoExts[ext] || audioExts[ext]) return 'media';
        return 'other';
    }

    function updateHeaderMeta(titleText, ext, downloadUrl) {
        var badge = document.getElementById(CFG.ids.badge);
        var title = document.getElementById(CFG.ids.title);
        var counter = document.getElementById(CFG.ids.counter);
        var prevBtn = document.getElementById(CFG.ids.prev);
        var nextBtn = document.getElementById(CFG.ids.next);
        var dlLink = document.getElementById(CFG.ids.download);

        if (title) title.textContent = titleText || '';
        if (badge) {
            badge.textContent = ext ? ext.toUpperCase() : 'FILE';
            badge.setAttribute('data-kind', badgeKindForExt(ext));
        }

        var hasMulti = activePlaylist && activePlaylist.length > 1 && activeIndex >= 0;
        if (counter) counter.textContent = hasMulti ? ((activeIndex + 1) + ' / ' + activePlaylist.length) : '';
        if (prevBtn) prevBtn.style.display = hasMulti ? 'inline-flex' : 'none';
        if (nextBtn) nextBtn.style.display = hasMulti ? 'inline-flex' : 'none';

        currentDownloadUrl = downloadUrl || '';
        if (dlLink) {
            if (currentDownloadUrl) {
                dlLink.href = currentDownloadUrl;
                dlLink.style.display = 'inline-flex';
            } else {
                dlLink.style.display = 'none';
            }
        }
    }

    function showModal(titleText, ext, downloadUrl) {
        ensureModal();
        if (!lastFocused) lastFocused = document.activeElement;
        if (currentViewer && currentViewer.dispose) { try { currentViewer.dispose(); } catch (_) { } }
        currentViewer = null;

        updateHeaderMeta(titleText, ext, downloadUrl);
        document.getElementById(CFG.ids.body).innerHTML = '<div class="csfg-center"><div class="csfg-spinner"></div><div>Loading preview...</div></div>';
        document.getElementById(CFG.ids.overlay).style.display = 'block';
        document.getElementById(CFG.ids.modal).style.display = 'flex';
        var closeBtn = document.getElementById(CFG.ids.close);
        if (closeBtn && closeBtn.focus) closeBtn.focus();
        // Capture on window, so the preview handles keys before the Synergy page does.
        window.removeEventListener('keydown', onGlobalKey, true);
        window.addEventListener('keydown', onGlobalKey, true);
    }

    function hideModal() {
        var o = document.getElementById(CFG.ids.overlay);
        var m = document.getElementById(CFG.ids.modal);
        if (o) o.style.display = 'none';
        if (m) {
            m.style.display = 'none';
            m.classList.remove('csfg-fullscreen');
        }
        isFullscreen = false;
        window.removeEventListener('keydown', onGlobalKey, true);
        if (currentViewer && currentViewer.dispose) try { currentViewer.dispose(); } catch (_) { }
        currentViewer = null;
        if (lastFocused && lastFocused.focus) { try { lastFocused.focus(); } catch (_) { } }
        lastFocused = null;
    }

    function setModalContent(nodeOrHtml) {
        var body = document.getElementById(CFG.ids.body);
        if (!body) return;
        if (typeof nodeOrHtml === 'string') body.innerHTML = nodeOrHtml;
        else { body.innerHTML = ''; body.appendChild(nodeOrHtml); }
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function showError(message) {
        var dlHtml = currentDownloadUrl
            ? '<a class="csfg-hbtn" href="' + escapeHtml(currentDownloadUrl) + '" download>' + ICONS.download + '<span>Download File</span></a>'
            : '';
        setModalContent('<div class="csfg-center"><div>' + escapeHtml(message || 'Unable to preview this file.') + '</div>' + dlHtml + '</div>');
    }

    // --- Dynamic resource loading ---
    var loadedScripts = {};
    function loadScriptOnce(url) {
        return new Promise(function (resolve, reject) {
            if (loadedScripts[url] === true) return resolve();
            if (loadedScripts[url] && loadedScripts[url].then) return loadedScripts[url].then(resolve, reject);
            var p = new Promise(function (res, rej) {
                var s = document.createElement('script');
                s.src = url; s.async = true; s.onload = function () { loadedScripts[url] = true; res(); };
                s.onerror = function () { delete loadedScripts[url]; rej(new Error('Failed to load ' + url)); };
                document.head.appendChild(s);
            });
            loadedScripts[url] = p;
            p.then(resolve, reject);
        });
    }

    function loadScriptWithFallback(urls) {
        var i = 0;
        function next() { if (i >= urls.length) return Promise.reject(new Error('All script sources failed')); var url = urls[i++]; return loadScriptOnce(url).catch(function () { return next(); }); }
        return next();
    }

    var loadedStyles = {};
    function loadStyleOnce(url) {
        return new Promise(function (resolve, reject) {
            if (loadedStyles[url] === true) return resolve();
            var l = document.createElement('link');
            l.rel = 'stylesheet';
            l.href = url;
            l.onload = function () { loadedStyles[url] = true; resolve(); };
            l.onerror = function () { reject(new Error('Failed to load ' + url)); };
            document.head.appendChild(l);
        });
    }

    function loadStyleWithFallback(urls) {
        var i = 0;
        function next() { if (i >= urls.length) return Promise.resolve(); var url = urls[i++]; return loadStyleOnce(url).catch(function () { return next(); }); }
        return next();
    }

    function ensureHljs() {
        var base = getScriptBase('CSSynergyX.FileGlance.js');
        return Promise.all([
            loadStyleWithFallback([base + 'highlight-github.min.css', CFG.cdn.hljsCss]),
            loadScriptWithFallback([base + 'highlight.min.js', CFG.cdn.hljs]).catch(function () { })
        ]);
    }

    function getScriptBase(fileName) {
        var scripts = document.getElementsByTagName('script');
        for (var i = 0; i < scripts.length; i++) {
            var src = scripts[i].getAttribute('src') || '';
            if (src.toLowerCase().indexOf(fileName.toLowerCase()) >= 0) {
                var idx = src.lastIndexOf('/');
                if (idx > -1) return src.substring(0, idx + 1);
            }
        }
        return '/docs/';
    }

    // --- Utilities ---
    function getExtFromName(name) {
        if (!name) return '';
        var q = name.split('?')[0];
        var f = q.split('#')[0];
        var i = f.lastIndexOf('.');
        return i >= 0 ? f.substring(i + 1).toLowerCase() : '';
    }

    function filenameFromLink(link) {
        if (!link) return '';
        var text = (link.textContent || link.innerText || '').trim();
        return text || '';
    }

    function buildViewUrl(href) {
        if (!href) return href;
        try {
            var u = new URL(href, window.location.href);
            u.searchParams.set('Download', '0');
            return u.toString();
        } catch (_) {
            var replaced = false;
            var out = href.replace(/([?&])Download=1/i, function (m, p1) { replaced = true; return p1 + 'Download=0'; });
            if (!replaced) out += (out.indexOf('?') >= 0 ? '&' : '?') + 'Download=0';
            return out;
        }
    }

    function fetchArrayBuffer(url) {
        return fetch(url, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); });
    }

    function fetchText(url) {
        return fetch(url, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); });
    }

    // --- Viewers ---
    function viewWithDocx(url) {
        var base = getScriptBase('CSSynergyX.FileGlance.js');
        var DOCX_LOCAL = base + 'docx-preview.js';
        var JSZIP_LOCAL = base + 'jszip.min.js';
        return loadScriptWithFallback([JSZIP_LOCAL, CFG.cdn.jszip])
            .then(function () { return loadScriptWithFallback([DOCX_LOCAL, CFG.cdn.docxjs]); })
            .then(function () {
                return fetchArrayBuffer(url).then(function (buf) {
                    var canvas = document.createElement('div');
                    canvas.className = 'csfg-docx-canvas';
                    var paper = document.createElement('div');
                    paper.className = 'csfg-docx-paper';
                    canvas.appendChild(paper);
                    setModalContent(canvas);
                    return window.docx && window.docx.renderAsync(buf, paper, null, { inWrapper: true })
                        .catch(function () { showError('Failed to render DOCX document.'); });
                });
            });
    }

    function viewWithXlsx(url) {
        var base = getScriptBase('CSSynergyX.FileGlance.js');
        var XLSX_LOCAL = base + 'xlsx.full.min.js';
        return loadScriptWithFallback([XLSX_LOCAL, CFG.cdn.xlsx]).then(function () {
            return fetchArrayBuffer(url).then(function (buf) {
                var data = new Uint8Array(buf);
                var wb = window.XLSX.read(data, { type: 'array' });
                var wrap = document.createElement('div');
                wrap.className = 'csfg-xlsx-wrap';

                var tabBar = document.createElement('div');
                tabBar.className = 'csfg-xlsx-tabs';
                var tabList = document.createElement('div');
                tabList.className = 'csfg-xlsx-tablist';

                var searchBox = document.createElement('div');
                searchBox.className = 'csfg-xlsx-search';
                var searchInput = document.createElement('input');
                searchInput.type = 'search';
                searchInput.className = 'csfg-xlsx-input';
                searchInput.placeholder = 'Filter rows...';
                searchInput.setAttribute('aria-label', 'Filter rows');
                var countLabel = document.createElement('span');
                countLabel.className = 'csfg-xlsx-count';
                searchBox.appendChild(searchInput);
                searchBox.appendChild(countLabel);

                tabBar.appendChild(tabList);
                tabBar.appendChild(searchBox);

                var grid = document.createElement('div');
                grid.className = 'csfg-xlsx-grid';

                function applyFilter() {
                    var q = (searchInput.value || '').toLowerCase().trim();
                    var rows = grid.querySelectorAll('table tr');
                    if (rows.length <= 1) { countLabel.textContent = ''; return; }
                    var shown = 0, total = rows.length - 1;
                    for (var r = 1; r < rows.length; r++) {
                        var match = !q || (rows[r].textContent || '').toLowerCase().indexOf(q) >= 0;
                        rows[r].style.display = match ? '' : 'none';
                        if (match) shown++;
                    }
                    countLabel.textContent = q ? (shown + ' / ' + total) : (total + ' rows');
                }

                searchInput.addEventListener('input', debounce(applyFilter, 120));

                function selectSheet(idx) {
                    var btns = tabList.querySelectorAll('.csfg-xlsx-tab');
                    for (var j = 0; j < btns.length; j++) {
                        if (j === idx) btns[j].classList.add('active');
                        else btns[j].classList.remove('active');
                    }
                    var name = wb.SheetNames[idx];
                    var ws = wb.Sheets[name];
                    grid.innerHTML = ws ? window.XLSX.utils.sheet_to_html(ws, { editable: false }) : '<div class="csfg-center">Empty sheet</div>';
                    grid.scrollTop = 0;
                    grid.scrollLeft = 0;
                    applyFilter();
                }

                for (var i = 0; i < wb.SheetNames.length; i++) {
                    var tab = document.createElement('button');
                    tab.type = 'button';
                    tab.className = 'csfg-xlsx-tab' + (i === 0 ? ' active' : '');
                    tab.textContent = wb.SheetNames[i];
                    tab.onclick = (function (idx) { return function () { selectSheet(idx); }; })(i);
                    tabList.appendChild(tab);
                }

                wrap.appendChild(tabBar);
                wrap.appendChild(grid);
                setModalContent(wrap);
                if (wb.SheetNames.length > 0) selectSheet(0);
                else grid.innerHTML = '<div class="csfg-center">No sheets found in workbook.</div>';
            });
        });
    }

    var hljsLangMap = {
        aspx: 'xml', ascx: 'xml', ashx: 'xml', asmx: 'xml', config: 'xml', htm: 'xml', html: 'xml',
        cs: 'csharp', js: 'javascript', ts: 'typescript', yml: 'yaml', md: 'markdown', sh: 'bash', ps1: 'powershell'
    };

    function highlightCode(text, ext) {
        if (ext !== 'log' && ext !== 'txt' && window.hljs) {
            try {
                var lang = hljsLangMap[ext] || ext;
                if (lang && window.hljs.getLanguage(lang)) {
                    return window.hljs.highlight(text, { language: lang, ignoreIllegals: true }).value;
                }
                return window.hljs.highlightAuto(text).value;
            } catch (_) { }
        }
        var esc = escapeHtml(text);
        if (ext === 'json') {
            return esc.replace(/(&quot;(?:\\.|[^&]|&(?!quot;))*&quot;)(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g, function (m, str, colon, bool, num) {
                if (str) return colon ? ('<span class="csfg-tok-key">' + str + '</span>' + colon) : ('<span class="csfg-tok-str">' + str + '</span>');
                if (bool) return '<span class="csfg-tok-bool">' + bool + '</span>';
                if (num) return '<span class="csfg-tok-num">' + num + '</span>';
                return m;
            });
        }
        if (ext === 'xml' || ext === 'html' || ext === 'htm' || ext === 'aspx' || ext === 'ascx' || ext === 'ashx' || ext === 'asmx' || ext === 'config') {
            return esc.replace(/(&lt;!--[\s\S]*?--&gt;)|(&lt;\/?[a-zA-Z0-9:_-]+)|([a-zA-Z0-9:_-]+=)(&quot;[^&]*&quot;)|(\/?&gt;)/g, function (m, cmt, tag, attr, val, close) {
                if (cmt) return '<span class="csfg-tok-cmt">' + cmt + '</span>';
                if (tag) return '<span class="csfg-tok-tag">' + tag + '</span>';
                if (attr) return '<span class="csfg-tok-attr">' + attr + '</span><span class="csfg-tok-str">' + val + '</span>';
                if (close) return '<span class="csfg-tok-tag">' + close + '</span>';
                return m;
            });
        }
        if (ext === 'log') {
            return esc.replace(/\b(\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}:\d{2}(?:[.,]\d+)?Z?)\b|\b(ERROR|FATAL|CRITICAL|FAIL(?:ED)?)\b|\b(WARN(?:ING)?)\b|\b(INFO|DEBUG|TRACE)\b|(&quot;(?:\\.|[^&]|&(?!quot;))*&quot;)/g, function (m, dt, err, warn, info, str) {
                if (dt) return '<span class="csfg-tok-num">' + dt + '</span>';
                if (err) return '<span class="csfg-tok-err">' + err + '</span>';
                if (warn) return '<span class="csfg-tok-warn">' + warn + '</span>';
                if (info) return '<span class="csfg-tok-info">' + info + '</span>';
                if (str) return '<span class="csfg-tok-str">' + str + '</span>';
                return m;
            });
        }
        if (ext === 'md') {
            return esc.replace(/^(#{1,6}\s.+)$/gm, '<span class="csfg-tok-key">$1</span>')
                      .replace(/(`[^`\n]+`)/g, '<span class="csfg-tok-str">$1</span>');
        }
        return esc;
    }

    function renderMarkdown(md) {
        var codeBlocks = [];
        var normalized = String(md || '').replace(/\r\n/g, '\n');
        normalized = normalized.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, function (_, lang, code) {
            var idx = codeBlocks.length;
            codeBlocks.push('<pre><code>' + highlightCode(code.replace(/\n$/, ''), (lang || '').toLowerCase()) + '</code></pre>');
            return '\u0000CODE' + idx + '\u0000';
        });

        function formatInline(s) {
            return escapeHtml(s)
                .replace(/`([^`]+)`/g, '<code>$1</code>')
                .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
                .replace(/\*([^*]+)\*/g, '<em>$1</em>')
                .replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (_, label, href) {
                    var clean = href.replace(/&amp;/g, '&').trim();
                    if (/^(https?:\/\/|mailto:|#|\/)/i.test(clean)) {
                        return '<a href="' + escapeHtml(clean) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>';
                    }
                    return label;
                });
        }

        var lines = normalized.split('\n');
        var out = [];
        var inUl = false, inOl = false;
        function closeLists() {
            if (inUl) { out.push('</ul>'); inUl = false; }
            if (inOl) { out.push('</ol>'); inOl = false; }
        }
        function splitTableRow(rowLine) {
            var s = rowLine.trim();
            if (s.charAt(0) === '|') s = s.substring(1);
            if (s.charAt(s.length - 1) === '|') s = s.substring(0, s.length - 1);
            var cells = s.split('|');
            for (var c = 0; c < cells.length; c++) cells[c] = cells[c].trim();
            return cells;
        }
        function parseTableSep(sepLine) {
            if (!sepLine || sepLine.indexOf('|') < 0 && sepLine.indexOf('-') < 0) return null;
            var parts = splitTableRow(sepLine);
            if (parts.length === 0) return null;
            var aligns = [];
            for (var p = 0; p < parts.length; p++) {
                var cell = parts[p];
                if (!/^:?-{1,}:?$/.test(cell)) return null;
                if (cell.charAt(0) === ':' && cell.charAt(cell.length - 1) === ':') aligns.push('center');
                else if (cell.charAt(cell.length - 1) === ':') aligns.push('right');
                else aligns.push('left');
            }
            return aligns;
        }

        for (var i = 0; i < lines.length; i++) {
            var line = lines[i];
            var cbMatch = line.match(/^\u0000CODE(\d+)\u0000$/);
            if (cbMatch) { closeLists(); out.push(codeBlocks[parseInt(cbMatch[1], 10)]); continue; }
            if (/^\s*$/.test(line)) { closeLists(); continue; }
            if (/^---+$/.test(line.trim())) { closeLists(); out.push('<hr/>'); continue; }
            if (line.indexOf('|') >= 0 && i + 1 < lines.length) {
                var aligns = parseTableSep(lines[i + 1]);
                if (aligns) {
                    closeLists();
                    var headers = splitTableRow(line);
                    var tbl = ['<table><thead><tr>'];
                    for (var h = 0; h < headers.length; h++) {
                        var al = aligns[h] || 'left';
                        tbl.push('<th style="text-align:' + al + '">' + formatInline(headers[h]) + '</th>');
                    }
                    tbl.push('</tr></thead><tbody>');
                    i += 2;
                    while (i < lines.length && lines[i].indexOf('|') >= 0 && !/^\s*$/.test(lines[i])) {
                        var rowCells = splitTableRow(lines[i]);
                        tbl.push('<tr>');
                        for (var rc = 0; rc < headers.length; rc++) {
                            var ral = aligns[rc] || 'left';
                            tbl.push('<td style="text-align:' + ral + '">' + formatInline(rowCells[rc] || '') + '</td>');
                        }
                        tbl.push('</tr>');
                        i++;
                    }
                    i--;
                    tbl.push('</tbody></table>');
                    out.push(tbl.join(''));
                    continue;
                }
            }
            var hMatch = line.match(/^(#{1,6})\s+(.+)$/);
            if (hMatch) {
                closeLists();
                var lvl = hMatch[1].length;
                out.push('<h' + lvl + '>' + formatInline(hMatch[2]) + '</h' + lvl + '>');
                continue;
            }
            var bqMatch = line.match(/^>\s?(.*)$/);
            if (bqMatch) { closeLists(); out.push('<blockquote>' + formatInline(bqMatch[1]) + '</blockquote>'); continue; }
            var ulMatch = line.match(/^\s*[-*]\s+(.+)$/);
            if (ulMatch) {
                if (inOl) { out.push('</ol>'); inOl = false; }
                if (!inUl) { out.push('<ul>'); inUl = true; }
                out.push('<li>' + formatInline(ulMatch[1]) + '</li>');
                continue;
            }
            var olMatch = line.match(/^\s*\d+\.\s+(.+)$/);
            if (olMatch) {
                if (inUl) { out.push('</ul>'); inUl = false; }
                if (!inOl) { out.push('<ol>'); inOl = true; }
                out.push('<li>' + formatInline(olMatch[1]) + '</li>');
                continue;
            }
            closeLists();
            out.push('<p>' + formatInline(line) + '</p>');
        }
        closeLists();
        return out.join('\n');
    }

    function viewAsText(url, ext) {
        return Promise.all([ensureHljs(), fetchText(url)]).then(function (results) {
            var txt = results[1];
            if (ext === 'json') {
                try { txt = JSON.stringify(JSON.parse(txt), null, 2); } catch (_) { }
            }
            var wrap = document.createElement('div');
            wrap.className = 'csfg-text-wrap';

            var scroll = document.createElement('div');
            scroll.className = 'csfg-text-scroll';

            function showSource() {
                var pre = document.createElement('pre');
                pre.className = 'csfg-text-pre hljs';
                pre.innerHTML = highlightCode(txt, ext);
                scroll.innerHTML = '';
                scroll.appendChild(pre);
            }

            if (ext === 'md') {
                var bar = document.createElement('div');
                bar.className = 'csfg-text-bar';
                var label = document.createElement('span');
                label.style.cssText = 'font:500 12px system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#71717a;';
                label.textContent = 'Markdown';

                var seg = document.createElement('div');
                seg.className = 'csfg-seg';
                var btnPrev = document.createElement('button');
                btnPrev.type = 'button';
                btnPrev.className = 'active';
                btnPrev.textContent = 'Preview';
                var btnSrc = document.createElement('button');
                btnSrc.type = 'button';
                btnSrc.textContent = 'Source';

                function showPreview() {
                    btnPrev.classList.add('active');
                    btnSrc.classList.remove('active');
                    var paper = document.createElement('div');
                    paper.className = 'csfg-md-paper';
                    paper.innerHTML = renderMarkdown(txt);
                    scroll.innerHTML = '';
                    scroll.appendChild(paper);
                }

                btnPrev.onclick = showPreview;
                btnSrc.onclick = function () {
                    btnSrc.classList.add('active');
                    btnPrev.classList.remove('active');
                    showSource();
                };

                seg.appendChild(btnPrev);
                seg.appendChild(btnSrc);
                bar.appendChild(label);
                bar.appendChild(seg);
                wrap.appendChild(bar);
                wrap.appendChild(scroll);
                setModalContent(wrap);
                showPreview();
            } else {
                wrap.appendChild(scroll);
                setModalContent(wrap);
                showSource();
            }
        });
    }

    function viewAsMedia(url, isAudio) {
        var wrap = document.createElement('div');
        wrap.className = 'csfg-media-wrap' + (isAudio ? ' csfg-audio' : '');
        var el = document.createElement(isAudio ? 'audio' : 'video');
        el.controls = true;
        el.autoplay = false;
        el.src = url;
        el.onerror = function () { showError('Failed to load media file.'); };
        wrap.appendChild(el);
        setModalContent(wrap);
        currentViewer = {
            kind: 'media',
            dispose: function () { try { el.pause(); el.removeAttribute('src'); el.load(); } catch (_) { } }
        };
        return Promise.resolve();
    }

    function viewInIframe(url) {
        var iframe = document.createElement('iframe');
        iframe.src = url;
        setModalContent(iframe);
        return Promise.resolve();
    }

    function viewAsImage(url) {
        var wrap = document.createElement('div');
        wrap.className = 'csfg-imgwrap grab';

        var toolbar = document.createElement('div');
        toolbar.className = 'csfg-zoom-toolbar';

        function makeBtn(html, title, onclick) {
            var b = document.createElement('button');
            b.type = 'button';
            b.innerHTML = html;
            if (title) b.title = title;
            b.onclick = onclick;
            return b;
        }

        var img = document.createElement('img');
        img.src = url;
        img.alt = '';

        var scale = 1, natW = 0, natH = 0, fitScale = 1, rotation = 0;
        var zoomLabel = document.createElement('span');
        zoomLabel.className = 'csfg-zoom-label';

        function updateLabel() { zoomLabel.textContent = Math.round(scale * 100) + '%'; }

        function applyScale(s) {
            scale = Math.max(0.05, Math.min(20, s));
            img.style.width = (natW * scale) + 'px';
            img.style.height = (natH * scale) + 'px';
            img.style.transform = rotation ? ('rotate(' + rotation + 'deg)') : '';
            updateLabel();
            centerScroll();
        }

        function computeFit() {
            var w = Math.max(1, (wrap.clientWidth || 1) - 32);
            var h = Math.max(1, (wrap.clientHeight || 1) - 64);
            fitScale = Math.min(w / Math.max(1, natW), h / Math.max(1, natH));
            if (!isFinite(fitScale) || fitScale <= 0) fitScale = 1;
            return fitScale;
        }

        function centerScroll() {
            var cw = wrap.clientWidth, ch = wrap.clientHeight;
            var iw = natW * scale, ih = natH * scale;
            img.style.left = Math.max(0, (cw - iw) / 2) + 'px';
            img.style.top = Math.max(0, (ch - ih) / 2) + 'px';
            if (iw > cw || ih > ch) {
                wrap.scrollLeft = Math.max(0, (iw - cw) / 2);
                wrap.scrollTop = Math.max(0, (ih - ch) / 2);
            }
        }

        function zoomIn() { applyScale(scale * 1.25); }
        function zoomOut() { applyScale(scale / 1.25); }
        function zoomFit() { applyScale(computeFit()); }
        function zoomActual() { rotation = 0; applyScale(1); }
        function rotateImg() { rotation = (rotation + 90) % 360; applyScale(scale); }

        var sep1 = document.createElement('div'); sep1.className = 'csfg-zoom-sep';
        toolbar.appendChild(makeBtn('−', 'Zoom out (-)', zoomOut));
        toolbar.appendChild(zoomLabel);
        toolbar.appendChild(makeBtn('+', 'Zoom in (+)', zoomIn));
        toolbar.appendChild(sep1);
        toolbar.appendChild(makeBtn('100%', 'Actual size (0)', zoomActual));
        toolbar.appendChild(makeBtn('Fit', 'Fit to window (F)', zoomFit));
        toolbar.appendChild(makeBtn(ICONS.rotate, 'Rotate 90° (R)', rotateImg));

        // Drag to pan
        var dragging = false, startX = 0, startY = 0, startSL = 0, startST = 0;

        function onMouseMove(e) {
            if (!dragging) return;
            var dx = startX - e.clientX;
            var dy = startY - e.clientY;
            wrap.scrollLeft = startSL + dx;
            wrap.scrollTop = startST + dy;
        }

        function onMouseUp() {
            if (!dragging) return;
            dragging = false;
            wrap.classList.remove('grabbing');
            wrap.classList.add('grab');
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
        }

        wrap.addEventListener('mousedown', function (e) {
            dragging = true;
            wrap.classList.add('grabbing');
            wrap.classList.remove('grab');
            startX = e.clientX;
            startY = e.clientY;
            startSL = wrap.scrollLeft;
            startST = wrap.scrollTop;
            window.addEventListener('mousemove', onMouseMove);
            window.addEventListener('mouseup', onMouseUp);
            e.preventDefault();
        });

        var onResize = debounce(function () { if (natW && natH) centerScroll(); }, 100);
        window.addEventListener('resize', onResize);

        currentViewer = {
            kind: 'image',
            onKey: function (e) {
                if (e.key === '+' || e.key === '=') { zoomIn(); e.preventDefault(); }
                else if (e.key === '-' || e.key === '_') { zoomOut(); e.preventDefault(); }
                else if (e.key === '0') { zoomActual(); e.preventDefault(); }
                else if (e.key === 'f' || e.key === 'F') { zoomFit(); e.preventDefault(); }
                else if (e.key === 'r' || e.key === 'R') { rotateImg(); e.preventDefault(); }
            },
            dispose: function () {
                dragging = false;
                window.removeEventListener('mousemove', onMouseMove);
                window.removeEventListener('mouseup', onMouseUp);
                window.removeEventListener('resize', onResize);
            }
        };

        img.onload = function () {
            natW = img.naturalWidth || img.width;
            natH = img.naturalHeight || img.height;
            computeFit();
            applyScale(fitScale);
            setTimeout(centerScroll, 0);
        };
        img.onerror = function () { showError('Failed to load image.'); };

        wrap.addEventListener('wheel', function (e) {
            if (!e.ctrlKey) return;
            e.preventDefault();
            var d = e.deltaY || 0;
            if (d > 0) zoomOut(); else zoomIn();
        }, { passive: false });

        img.addEventListener('dblclick', function (e) {
            e.preventDefault();
            if (Math.abs(scale - 1) < 0.01) zoomFit();
            else applyScale(1);
        });

        wrap.appendChild(img);
        setModalContent(wrap);
        var body = document.getElementById(CFG.ids.body);
        if (body) body.appendChild(toolbar);
        updateLabel();
        return Promise.resolve();
    }

    function debounce(fn, ms) { var t; return function () { clearTimeout(t); var a = arguments, c = this; t = setTimeout(function () { fn.apply(c, a); }, ms); }; }

    // --- Public viewer dispatch ---
    var viewers = {
        docx: viewWithDocx,
        xlsx: viewWithXlsx,
        xls: viewWithXlsx,
        csv: viewWithXlsx,
        pdf: viewInIframe
    };
    var imageExts = { png: 1, jpg: 1, jpeg: 1, gif: 1, bmp: 1, webp: 1, svg: 1 };
    var textExts = { txt: 1, log: 1, json: 1, xml: 1, md: 1, aspx: 1, ascx: 1, ashx: 1, asmx: 1, cs: 1, js: 1, ts: 1, css: 1, html: 1, htm: 1, sql: 1, yml: 1, yaml: 1, ini: 1, config: 1, sh: 1, ps1: 1 };
    var videoExts = { mp4: 1, webm: 1, ogg: 1 };
    var audioExts = { mp3: 1, wav: 1, m4a: 1 };

    function viewFile(url, displayName, playlistIdx, downloadUrl) {
        if (typeof playlistIdx === 'number') activeIndex = playlistIdx;
        else activeIndex = -1;

        var ext = getExtFromName(displayName || url);
        showModal(displayName || '', ext, downloadUrl || url);

        if (viewers[ext]) {
            return viewers[ext](url).catch(function () { showError('Failed to preview ' + ext.toUpperCase() + ' file.'); });
        }
        if (imageExts[ext]) {
            return viewAsImage(url).catch(function () { showError('Failed to preview image.'); });
        }
        if (textExts[ext]) {
            return viewAsText(url, ext).catch(function () { showError('Failed to preview text file.'); });
        }
        if (videoExts[ext]) {
            return viewAsMedia(url, false).catch(function () { showError('Failed to preview video.'); });
        }
        if (audioExts[ext]) {
            return viewAsMedia(url, true).catch(function () { showError('Failed to preview audio.'); });
        }
        hideModal();
        window.open(url, '_blank');
        return Promise.resolve();
    }

    // --- Table enhancement ---
    function closestTd(el) { while (el && el.nodeType === 1 && el.tagName !== 'TD') el = el.parentNode; return (el && el.tagName === 'TD') ? el : null; }
    function closestTr(el) { while (el && el.nodeType === 1 && el.tagName !== 'TR') el = el.parentNode; return (el && el.tagName === 'TR') ? el : null; }
    function findSiblingLinkCell(td) {
        if (!td) return null;
        var link = null;
        var prev = td.previousElementSibling;
        while (prev) { link = prev.querySelector ? prev.querySelector('a') : null; if (link) return link; prev = prev.previousElementSibling; }
        var next = td.nextElementSibling;
        while (next) { link = next.querySelector ? next.querySelector('a') : null; if (link) return link; next = next.nextElementSibling; }
        return null;
    }

    function isSupportedExt(ext) {
        return !!(viewers[ext] || imageExts[ext] || textExts[ext] || videoExts[ext] || audioExts[ext]);
    }

    function triggerDownload(url, filename) {
        if (!url) return;
        var a = document.createElement('a');
        a.href = url;
        if (filename) a.setAttribute('download', filename);
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }

    function detectHostAccentColor(tbl) {
        try {
            var sample = tbl.querySelector('button.liButton') || tbl.querySelector('a[href]') || document.querySelector('a[href]');
            if (!sample || !window.getComputedStyle) return;
            var c = window.getComputedStyle(sample).color;
            if (c && c !== 'transparent' && c !== 'rgba(0, 0, 0, 0)') {
                document.documentElement.style.setProperty('--csfg-accent', c);
            }
        } catch (_) { }
    }

    function createViewButton(item, idx, baseClassName, supported, playlist) {
        var viewBtn = document.createElement('button');
        viewBtn.type = 'button';
        viewBtn.className = (baseClassName ? baseClassName + ' ' : '') + 'csfg-view-btn';
        viewBtn.setAttribute('data-fg-view', '1');
        if (supported) {
            viewBtn.innerHTML = ICONS.eye + '<span>View</span>';
            viewBtn.title = 'Preview ' + (item.name || 'file');
            // Each table has its own list for Previous and Next.
            viewBtn.onclick = function () { activePlaylist = playlist; viewFile(item.url, item.name, idx, item.downloadUrl); return false; };
        } else {
            viewBtn.innerHTML = ICONS.download + '<span>Download</span>';
            viewBtn.title = 'Download ' + (item.name || 'file');
            viewBtn.onclick = function () { triggerDownload(item.downloadUrl, item.name); return false; };
        }
        return viewBtn;
    }

    function addViewButtons(clientId) {
        function run() {
            ensureStyles();
            var tbl = document.getElementById(clientId);
            if (!tbl) return;

            detectHostAccentColor(tbl);

            var playlist = [];
            var links = tbl.querySelectorAll('a[href]');
            for (var i = 0; i < links.length; i++) {
                var link = links[i];
                var href = link.href || link.getAttribute('href');
                if (!href || href.indexOf('javascript:') === 0 || href.charAt(0) === '#') continue;

                var linkTd = closestTd(link);
                if (!linkTd) continue;

                var nextTd = linkTd.nextElementSibling;
                var prevTd = linkTd.previousElementSibling;
                var nextDel = (nextTd && nextTd.tagName === 'TD') ? nextTd.querySelector('button.liButton[onclick^="DeleteAttachment"]') : null;
                var prevDel = (prevTd && prevTd.tagName === 'TD') ? prevTd.querySelector('button.liButton[onclick^="DeleteAttachment"]') : null;

                var delBtn = nextDel || prevDel || null;
                var targetCell = nextDel ? nextTd
                    : (prevDel ? prevTd
                    : ((nextTd && nextTd.tagName === 'TD' && !nextTd.querySelector('a[href]')) ? nextTd : linkTd));

                if (targetCell.querySelector('button[data-fg-view="1"]')) continue;

                var name = filenameFromLink(link);
                var ext = getExtFromName(name || href);
                var supported = isSupportedExt(ext);
                var item = { url: buildViewUrl(href), downloadUrl: href, name: name };
                var idx = -1;
                if (supported) {
                    idx = playlist.length;
                    playlist.push(item);
                }

                var btn = createViewButton(item, idx, delBtn ? delBtn.className : '', supported, playlist);
                if (delBtn) {
                    targetCell.style.whiteSpace = 'nowrap';
                    targetCell.insertBefore(btn, delBtn);
                } else {
                    targetCell.appendChild(btn);
                }
            }
        }
        if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', run); } else { run(); }
    }

    // Adds buttons to the standard attachments and to every free attachment field on the page.
    function addAllViewButtons() {
        function run() {
            var tables = document.querySelectorAll('table[id$="tblAttachments"], table[id*="tblFreeAttachmentField_"]');
            for (var i = 0; i < tables.length; i++) addViewButtons(tables[i].id);
        }
        if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', run); } else { run(); }
    }

    // --- Exports ---
    window.CSFileGlance = window.CSFileGlance || {};
    window.CSFileGlance.addViewButtons = addViewButtons;
    window.CSFileGlance.addAllViewButtons = addAllViewButtons;
    window.CSFileGlance.viewFile = viewFile;
})(window, document);
