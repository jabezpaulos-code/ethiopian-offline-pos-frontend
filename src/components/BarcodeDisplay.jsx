import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";

export default function BarcodeDisplay({
    value,
    format = "CODE128",
    height = 60,
    width = 2,
    fontSize = 14,
    displayValue = true,
    className = "",
}) {
    const svgRef = useRef(null);

    useEffect(() => {
        if (!svgRef.current || !value) return;

        try {
            JsBarcode(svgRef.current, String(value), {
                format,
                height,
                width,
                fontSize,
                displayValue,
                margin: 8,
                background: "transparent",
                lineColor: "currentColor",
            });
        } catch (err) {
            // Invalid barcode value for this format — silently ignore
            console.warn("Barcode render failed:", err.message);
        }
    }, [value, format, height, width, fontSize, displayValue]);

    if (!value) return null;

    return (
        <svg
            ref={svgRef}
            className={`text-slate-900 dark:text-slate-100 ${className}`}
        />
    );
}