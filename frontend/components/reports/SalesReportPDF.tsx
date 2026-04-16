import React from 'react'
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from '@react-pdf/renderer'

Font.register({
  family: 'Helvetica',
  fonts: [{ src: 'https://fonts.gstatic.com/s/roboto/v20/KFOmCnqEu92Fr1Mu4mxK.woff2' }],
})

const styles = StyleSheet.create({
  page: { flexDirection: 'column', backgroundColor: '#FFFFFF', padding: 40, fontFamily: 'Helvetica' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, borderBottomWidth: 2, borderBottomColor: '#059669', paddingBottom: 15 },
  companyInfo: { flexDirection: 'column' },
  companyName: { fontSize: 22, fontWeight: 'bold', color: '#059669', marginBottom: 4 },
  companyDetails: { fontSize: 9, color: '#64748b' },
  reportInfo: { flexDirection: 'column', alignItems: 'flex-end' },
  reportTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b', marginBottom: 4 },
  reportDate: { fontSize: 9, color: '#64748b', marginBottom: 2 },
  logoPlaceholder: { width: 50, height: 50, backgroundColor: '#059669', borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  logoText: { color: '#ffffff', fontSize: 14, fontWeight: 'bold' },
  summarySection: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, gap: 10 },
  summaryCard: { flex: 1, backgroundColor: '#f0fdf4', padding: 12, borderRadius: 6, borderLeftWidth: 3, borderLeftColor: '#059669' },
  summaryCardTitle: { fontSize: 9, color: '#64748b', marginBottom: 4, textTransform: 'uppercase' },
  summaryCardValue: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  summaryCardChange: { fontSize: 8, color: '#10b981', marginTop: 2 },
  sectionTitle: { fontSize: 12, fontWeight: 'bold', color: '#1e293b', marginBottom: 10, marginTop: 15 },
  tableHeader: { flexDirection: 'row', backgroundColor: '#059669', padding: 10, borderTopLeftRadius: 6, borderTopRightRadius: 6, marginBottom: 2 },
  tableHeaderText: { fontSize: 9, fontWeight: 'bold', color: '#ffffff', textTransform: 'uppercase' },
  tableRow: { flexDirection: 'row', padding: 10, borderBottomWidth: 1, borderBottomColor: '#e2e8f0', backgroundColor: '#ffffff' },
  tableRowAlt: { backgroundColor: '#f8fafc' },
  tableCell: { fontSize: 9, color: '#334155' },
  tableCellBold: { fontSize: 9, fontWeight: 'bold', color: '#1e293b' },
  colDate: { width: '15%' },
  colProduct: { width: '30%' },
  colQty: { width: '12%', textAlign: 'right' },
  colUnitPrice: { width: '18%', textAlign: 'right' },
  colTotal: { width: '15%', textAlign: 'right' },
  colStatus: { width: '10%' },
  footer: { position: 'absolute', bottom: 30, left: 40, right: 40, flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingTop: 10 },
  footerText: { fontSize: 8, color: '#94a3b8' },
})

interface SalesItem {
  id: number
  date: string
  invoice_no: string
  product_name: string
  quantity: number
  unit_price: number
  total: number
  status: 'Completed' | 'Pending' | 'Cancelled'
}

interface SalesReportData {
  companyName: string
  companyAddress: string
  companyPhone: string
  companyEmail: string
  reportTitle: string
  dateRange: string
  generatedAt: string
  generatedBy: string
  totalSales: number
  totalOrders: number
  averageOrder: number
  pendingOrders: number
  salesItems: SalesItem[]
}

const SalesReportPDF = ({ data }: { data: SalesReportData }) => (
  <Document>
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={styles.logoPlaceholder}><Text style={styles.logoText}>BH</Text></View>
          <View style={styles.companyInfo}>
            <Text style={styles.companyName}>{data.companyName}</Text>
            <Text style={styles.companyDetails}>{data.companyAddress}</Text>
            <Text style={styles.companyDetails}>{data.companyPhone} | {data.companyEmail}</Text>
          </View>
        </View>
        <View style={styles.reportInfo}>
          <Text style={styles.reportTitle}>{data.reportTitle}</Text>
          <Text style={styles.reportDate}>{data.dateRange}</Text>
          <Text style={styles.reportDate}>Generated: {data.generatedAt}</Text>
        </View>
      </View>

      <View style={styles.summarySection}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryCardTitle}>Total Sales</Text>
          <Text style={styles.summaryCardValue}>${data.totalSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
          <Text style={styles.summaryCardChange}>Revenue Generated</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryCardTitle}>Total Orders</Text>
          <Text style={styles.summaryCardValue}>{data.totalOrders.toLocaleString()}</Text>
          <Text style={styles.summaryCardChange}>Completed Transactions</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryCardTitle}>Average Order</Text>
          <Text style={styles.summaryCardValue}>${data.averageOrder.toFixed(2)}</Text>
          <Text style={styles.summaryCardChange}>Per Transaction</Text>
        </View>
        <View style={[styles.summaryCard, { borderLeftColor: data.pendingOrders > 0 ? '#ef4444' : '#10b981' }]}>
          <Text style={styles.summaryCardTitle}>Pending Orders</Text>
          <Text style={[styles.summaryCardValue, { color: data.pendingOrders > 0 ? '#ef4444' : '#1e293b' }]}>{data.pendingOrders}</Text>
          <Text style={styles.summaryCardChange}>Awaiting Completion</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Sales Transactions</Text>
      <View>
        <View style={styles.tableHeader}>
          <Text style={[styles.tableHeaderText, styles.colDate]}>Date</Text>
          <Text style={[styles.tableHeaderText, styles.colProduct]}>Product</Text>
          <Text style={[styles.tableHeaderText, styles.colQty]}>Qty</Text>
          <Text style={[styles.tableHeaderText, styles.colUnitPrice]}>Unit Price</Text>
          <Text style={[styles.tableHeaderText, styles.colTotal]}>Total</Text>
          <Text style={[styles.tableHeaderText, styles.colStatus]}>Status</Text>
        </View>
        {data.salesItems.map((item, index) => (
          <View key={item.id} style={[styles.tableRow, index % 2 === 1 ? styles.tableRowAlt : {}]}>
            <Text style={[styles.tableCell, styles.colDate]}>{item.date}</Text>
            <Text style={[styles.tableCell, styles.colProduct]}>{item.product_name}</Text>
            <Text style={[styles.tableCell, styles.colQty]}>{item.quantity}</Text>
            <Text style={[styles.tableCell, styles.colUnitPrice]}>${item.unit_price.toFixed(2)}</Text>
            <Text style={[styles.tableCellBold, styles.colTotal]}>${item.total.toFixed(2)}</Text>
            <Text style={[styles.tableCell, styles.colStatus]}>{item.status}</Text>
          </View>
        ))}
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Generated by: {data.generatedBy}</Text>
        <Text style={styles.footerText}>BizHub Inventory Management System</Text>
        <Text style={styles.footerText}>© {new Date().getFullYear()} All Rights Reserved</Text>
      </View>
    </Page>
  </Document>
)

export default SalesReportPDF
export type { SalesReportData, SalesItem }
