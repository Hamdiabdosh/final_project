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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, borderBottomWidth: 2, borderBottomColor: '#7c3aed', paddingBottom: 15 },
  companyInfo: { flexDirection: 'column' },
  companyName: { fontSize: 22, fontWeight: 'bold', color: '#7c3aed', marginBottom: 4 },
  companyDetails: { fontSize: 9, color: '#64748b' },
  reportInfo: { flexDirection: 'column', alignItems: 'flex-end' },
  reportTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b', marginBottom: 4 },
  reportDate: { fontSize: 9, color: '#64748b', marginBottom: 2 },
  logoPlaceholder: { width: 50, height: 50, backgroundColor: '#7c3aed', borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  logoText: { color: '#ffffff', fontSize: 14, fontWeight: 'bold' },
  sectionTitle: { fontSize: 12, fontWeight: 'bold', color: '#1e293b', marginBottom: 10, marginTop: 15 },
  summarySection: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, gap: 10 },
  summaryCard: { flex: 1, padding: 12, borderRadius: 6, borderLeftWidth: 3 },
  summaryCardTitle: { fontSize: 9, color: '#64748b', marginBottom: 4, textTransform: 'uppercase' },
  summaryCardValue: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  summaryCardChange: { fontSize: 8, marginTop: 2 },
  plSection: { marginTop: 15 },
  plRow: { flexDirection: 'row', justifyContent: 'space-between', padding: 10, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  plRowBold: { flexDirection: 'row', justifyContent: 'space-between', padding: 10, backgroundColor: '#f8fafc', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  plLabel: { fontSize: 10, color: '#334155' },
  plLabelBold: { fontSize: 10, fontWeight: 'bold', color: '#1e293b' },
  plValue: { fontSize: 10, color: '#334155', textAlign: 'right' },
  plValueBold: { fontSize: 10, fontWeight: 'bold', color: '#1e293b', textAlign: 'right' },
  plValueGreen: { fontSize: 10, fontWeight: 'bold', color: '#10b981', textAlign: 'right' },
  plValueRed: { fontSize: 10, fontWeight: 'bold', color: '#ef4444', textAlign: 'right' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 8, backgroundColor: '#7c3aed', borderTopLeftRadius: 6, borderTopRightRadius: 6 },
  sectionHeaderText: { fontSize: 10, fontWeight: 'bold', color: '#ffffff' },
  footer: { position: 'absolute', bottom: 30, left: 40, right: 40, flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingTop: 10 },
  footerText: { fontSize: 8, color: '#94a3b8' },
})

interface ProfitLossReportData {
  companyName: string
  companyAddress: string
  companyPhone: string
  companyEmail: string
  reportTitle: string
  dateRange: string
  generatedAt: string
  generatedBy: string
  totalRevenue: number
  totalExpenses: number
  grossProfit: number
  netProfit: number
  profitMargin: number
  revenueBreakdown: { category: string; amount: number }[]
  expenseBreakdown: { category: string; amount: number }[]
}

const ProfitLossReportPDF = ({ data }: { data: ProfitLossReportData }) => (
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
        <View style={[styles.summaryCard, { backgroundColor: '#f0fdf4', borderLeftColor: '#10b981' }]}>
          <Text style={styles.summaryCardTitle}>Total Revenue</Text>
          <Text style={styles.summaryCardValue}>${data.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
          <Text style={[styles.summaryCardChange, { color: '#10b981' }]}>Income Generated</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: '#fef2f2', borderLeftColor: '#ef4444' }]}>
          <Text style={styles.summaryCardTitle}>Total Expenses</Text>
          <Text style={styles.summaryCardValue}>${data.totalExpenses.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
          <Text style={[styles.summaryCardChange, { color: '#ef4444' }]}>Total Costs</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: '#faf5ff', borderLeftColor: '#7c3aed' }]}>
          <Text style={styles.summaryCardTitle}>Net Profit</Text>
          <Text style={styles.summaryCardValue}>${data.netProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
          <Text style={[styles.summaryCardChange, { color: data.netProfit >= 0 ? '#10b981' : '#ef4444' }]}>{data.netProfit >= 0 ? 'Profit' : 'Loss'}</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: '#fff7ed', borderLeftColor: '#f59e0b' }]}>
          <Text style={styles.summaryCardTitle}>Profit Margin</Text>
          <Text style={styles.summaryCardValue}>{data.profitMargin.toFixed(1)}%</Text>
          <Text style={[styles.summaryCardChange, { color: data.profitMargin >= 0 ? '#10b981' : '#ef4444' }]}>Margin Rate</Text>
        </View>
      </View>

      {/* Revenue Breakdown */}
      <Text style={styles.sectionTitle}>Revenue Breakdown</Text>
      <View>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionHeaderText, { width: '60%' }]}>Category</Text>
          <Text style={[styles.sectionHeaderText, { textAlign: 'right', width: '40%' }]}>Amount</Text>
        </View>
        {data.revenueBreakdown.map((item, index) => (
          <View key={index} style={styles.plRow}>
            <Text style={styles.plLabel}>{item.category}</Text>
            <Text style={styles.plValue}>${item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
          </View>
        ))}
        <View style={styles.plRowBold}>
          <Text style={styles.plLabelBold}>Total Revenue</Text>
          <Text style={styles.plValueBold}>${data.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
        </View>
      </View>

      {/* Expense Breakdown */}
      <Text style={styles.sectionTitle}>Expense Breakdown</Text>
      <View>
        <View style={[styles.sectionHeader, { backgroundColor: '#ef4444' }]}>
          <Text style={[styles.sectionHeaderText, { width: '60%' }]}>Category</Text>
          <Text style={[styles.sectionHeaderText, { textAlign: 'right', width: '40%' }]}>Amount</Text>
        </View>
        {data.expenseBreakdown.map((item, index) => (
          <View key={index} style={styles.plRow}>
            <Text style={styles.plLabel}>{item.category}</Text>
            <Text style={styles.plValue}>${item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
          </View>
        ))}
        <View style={styles.plRowBold}>
          <Text style={styles.plLabelBold}>Total Expenses</Text>
          <Text style={styles.plValueBold}>${data.totalExpenses.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
        </View>
      </View>

      {/* Net Result */}
      <View style={[styles.plRowBold, { marginTop: 15, backgroundColor: data.netProfit >= 0 ? '#f0fdf4' : '#fef2f2' }]}>
        <Text style={styles.plLabelBold}>{data.netProfit >= 0 ? 'NET PROFIT' : 'NET LOSS'}</Text>
        <Text style={data.netProfit >= 0 ? styles.plValueGreen : styles.plValueRed}>
          ${Math.abs(data.netProfit).toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </Text>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Generated by: {data.generatedBy}</Text>
        <Text style={styles.footerText}>BizHub Inventory Management System</Text>
        <Text style={styles.footerText}>© {new Date().getFullYear()} All Rights Reserved</Text>
      </View>
    </Page>
  </Document>
)

export default ProfitLossReportPDF
export type { ProfitLossReportData }
