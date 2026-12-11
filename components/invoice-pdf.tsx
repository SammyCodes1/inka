import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatIsoDate } from "@/lib/dates";
import { formatMoney } from "@/lib/invoices/format-money";
import type { PublicInvoice } from "@/lib/invoices/public";

const styles = StyleSheet.create({
  page: { padding: 48, fontFamily: "Helvetica", fontSize: 11, color: "#141413" },
  kicker: { fontSize: 9, letterSpacing: 1.2, color: "#5c5952" },
  title: { fontSize: 28, marginTop: 8, marginBottom: 8 },
  line: { marginTop: 4, color: "#2a2a28" },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottom: "1px solid #e4e1d8",
    paddingVertical: 8,
  },
  label: { color: "#5c5952" },
  total: { marginTop: 16, fontSize: 16 },
  note: { marginTop: 24, color: "#5c5952" },
});

export function InvoicePdfDocument({ invoice }: { invoice: PublicInvoice }) {
  const open = invoice.totalMinor - invoice.amountPaidMinor;
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.kicker}>{invoice.number}</Text>
        <Text style={styles.title}>{invoice.businessName}</Text>
        <Text style={styles.line}>Issued to {invoice.clientName}</Text>
        <View style={styles.row}>
          <Text>{invoice.description}</Text>
          <Text>
            {invoice.quantity} · {formatMoney(invoice.totalMinor, invoice.currency)}
          </Text>
        </View>
        <Text style={styles.line}>Issued {formatIsoDate(invoice.issuedOn)}</Text>
        <Text style={styles.line}>Due {formatIsoDate(invoice.dueDate)}</Text>
        <Text style={styles.line}>Paid {formatMoney(invoice.amountPaidMinor, invoice.currency)}</Text>
        <Text style={styles.total}>Open {formatMoney(open, invoice.currency)}</Text>
        <Text style={styles.note}>{invoice.paymentNote}</Text>
      </Page>
    </Document>
  );
}
