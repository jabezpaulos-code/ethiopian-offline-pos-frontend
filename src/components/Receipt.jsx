import { forwardRef } from "react";

const Receipt = forwardRef(function Receipt(
    { sale, settings, paperWidth = "80mm" },
    ref
) {
    if (!sale || !settings) return null;

    const is58 = paperWidth === "58mm";
    const fontSize = is58 ? "10px" : "12px";
    const widthPx = is58 ? "220px" : "300px";

    const symbol = settings.currencySymbol || "Br";
    const before = settings.currencyPosition !== "after";

    const money = (n) => {
        const v = Number(n || 0).toFixed(settings.decimalPlaces ?? 2);
        return before ? `${symbol} ${v}` : `${v} ${symbol}`;
    };

    const fmtDate = (d) => {
        if (!d) return "";
        return new Date(d).toLocaleString(undefined, {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const separator = "------------------------------------------------";

    const styles = {
        wrap: {
            width: widthPx,
            background: "white",
            color: "black",
            fontFamily: 'ui-monospace, "Courier New", monospace',
            fontSize,
            lineHeight: 1.35,
            padding: "12px",
        },
        center: { textAlign: "center" },
        bold: { fontWeight: 700 },
        big: { fontSize: is58 ? "13px" : "15px" },
        row: { display: "flex", justifyContent: "space-between", gap: "4px" },
        sep: { whiteSpace: "pre", letterSpacing: 0 },
        mb: { marginBottom: "2px" },
        mt: { marginTop: "8px" },
        mt3: { marginTop: "12px" },
        tiny: { fontSize: "10px", opacity: 0.7 },
    };

    return (
        <div ref={ref} style={styles.wrap}>
            {/* Header */}
            <div style={styles.center}>
                <div style={{ ...styles.bold, ...styles.big, textTransform: "uppercase" }}>
                    {settings.companyName || "My Business"}
                </div>
                {settings.address && <div>{settings.address}</div>}
                {settings.phoneNumber && <div>Tel: {settings.phoneNumber}</div>}
                {settings.tin && <div>TIN: {settings.tin}</div>}
            </div>

            <div style={styles.sep}>{separator}</div>

            {/* Sale info */}
            <div style={styles.row}>
                <span>Receipt</span>
                <span style={styles.bold}>{sale.saleNumber}</span>
            </div>
            <div style={styles.row}>
                <span>Date</span>
                <span>{fmtDate(sale.saleDate)}</span>
            </div>
            <div style={styles.row}>
                <span>Cashier</span>
                <span>{sale.username}</span>
            </div>
            {sale.customerName && (
                <div style={styles.row}>
                    <span>Customer</span>
                    <span>{sale.customerName}</span>
                </div>
            )}

            <div style={styles.sep}>{separator}</div>

            {/* Items */}
            <div style={{ ...styles.row, ...styles.bold }}>
                <span>Item</span>
                <span>Amount</span>
            </div>
            <div style={styles.sep}>{separator}</div>

            {sale.items?.map((it) => (
                <div key={it.id} style={styles.mb}>
                    <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {it.productName}
                    </div>
                    <div style={styles.row}>
                        <span>
                            {Number(it.quantity)} × {money(it.unitPrice)}
                        </span>
                        <span>{money(it.total)}</span>
                    </div>
                </div>
            ))}

            <div style={styles.sep}>{separator}</div>

            {/* Totals */}
            <div style={styles.row}>
                <span>Subtotal</span>
                <span>{money(sale.subTotal)}</span>
            </div>
            {Number(sale.discount) > 0 && (
                <div style={styles.row}>
                    <span>Discount</span>
                    <span>-{money(sale.discount)}</span>
                </div>
            )}
            {settings.taxEnabled && (
                <div style={styles.row}>
                    <span>
                        {settings.taxName || "Tax"}
                        {settings.taxInclusive ? " (incl.)" : ""}
                    </span>
                    <span>{money(sale.tax)}</span>
                </div>
            )}

            <div style={styles.sep}>{separator}</div>

            <div style={{ ...styles.row, ...styles.bold, ...styles.big }}>
                <span>TOTAL</span>
                <span>{money(sale.total)}</span>
            </div>

            <div style={styles.sep}>{separator}</div>

            {/* Payments */}
            {sale.payments?.length > 0 ? (
                sale.payments.map((p) => (
                    <div key={p.id} style={styles.row}>
                        <span>{p.paymentMethod}</span>
                        <span>{money(p.amount)}</span>
                    </div>
                ))
            ) : (
                <div style={styles.row}>
                    <span>Payment</span>
                    <span>{sale.paymentStatus}</span>
                </div>
            )}

            <div style={styles.sep}>{separator}</div>

            {/* Footer */}
            <div style={{ ...styles.center, ...styles.mt }}>
                {(settings.receiptFooter || "Thank you for your business!")
                    .split("\n")
                    .map((l, i) => (
                        <div key={i}>{l}</div>
                    ))}
            </div>

            <div style={{ ...styles.center, ...styles.mt3, ...styles.tiny }}>
                Powered by POS System
            </div>
        </div>
    );
});

export default Receipt;