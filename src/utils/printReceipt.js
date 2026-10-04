/**
 * Prints the given HTML in a hidden iframe so only that content prints,
 * not the whole app.
 *
 * Uses a Blob URL instead of doc.write() so it works with strict CSP.
 */
export function printHtml(html) {
    // Remove any stale iframe
    const existing = document.getElementById("__print_frame__");
    if (existing) existing.remove();

    const fullHtml = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8" />
            <title>Receipt</title>
            <style>
                * { box-sizing: border-box; }
                html, body {
                    margin: 0;
                    padding: 0;
                    background: white;
                    color: black;
                    font-family: ui-monospace, "Courier New", monospace;
                }
                @page { margin: 4mm; }
                @media print {
                    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                }
            </style>
        </head>
        <body>${html}</body>
        </html>
    `;

    const blob = new Blob([fullHtml], { type: "text/html" });
    const url = URL.createObjectURL(blob);

    const iframe = document.createElement("iframe");
    iframe.id = "__print_frame__";
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.visibility = "hidden";
    iframe.src = url;
    document.body.appendChild(iframe);

    iframe.onload = () => {
        try {
            iframe.contentWindow.focus();
            iframe.contentWindow.print();
        } catch (err) {
            console.error("Print failed:", err);
        } finally {
            setTimeout(() => {
                const f = document.getElementById("__print_frame__");
                if (f) f.remove();
                URL.revokeObjectURL(url);
            }, 1000);
        }
    };
}