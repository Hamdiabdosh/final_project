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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, borderBottomWidth: 2, borderBottomColor: '#dc2626', paddingBottom: 15 },
  companyInfo: { flexDirection: 'column' },
  companyName: { fontSize: 22, fontWeight: 'bold', color: '#dc2626', marginBottom: 4 },
  companyDetails: { fontSize: 9, color: '#64748b' },
  reportInfo: { flexDirection: 'column', alignItems: 'flex-end' },
  reportTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b', marginBottom: 4 },
  reportDate: { fontSize: 9, color: '#64748b', marginBottom: 2 },
  logoPlaceholder: { width: 50, height: 50, backgroundColor: '#dc2626', borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  logoText: { color: '#ffffff', fontSize: 14, fontWeight: 'bold' },
  summarySection: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, gap: 10 },
  summaryCard: { flex: 1, backgroundColor: '#fef2f2', padding: 12, borderRadius: 6, borderLeftWidth: 3, borderLeftColor: '#dc2626' },
  summaryCardTitle: { fontSize: 9, color: '#64748b', marginBottom: 4, textTransform: 'uppercase' },
  summaryCardValue: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  summaryCardChange: { fontSize: 8, color: '#ef4444', marginTop: 2 },
  sectionTitle: { fontSize: 12, fontWeight: 'bold', color: '#1e293b', marginBottom: 10, marginTop: 15 },
  tableHeader: { flexDirection: 'row', backgroundColor: '#dc2626', padding: 10, borderTopLeftRadius: 6, borderTopRightRadius: 6, marginBottom: 2 },
  tableHeaderText: { fontSize: 9, fontWeight: 'bold', color: '#ffffff', textTransform: 'uppercase' },
  tableRow: { flexDirection: 'row', padding: 10, borderBottomWidth: 1, borderBottomColor: '#e2e8f0', backgroundColor: '#ffffff' },
  tableRowAlt: { backgroundColor: '#f8fafc' },
  tableCell: { fontSize: 9, color: '#334155' },
  tableCellBold: { fontSize: 9, fontWeight: 'bold', color: '#1e293b' },
  colDate: { width: '15%' },
  colCategory: { width: '20%' },
  colDescription: { width: '30%' },
  colBranch: { width: '15%' },
  colAmount: { width: '20%', textAlign: 'right' },
  pieSection: { flexDirection: 'row', marginTop: 20, gap: 20 },
  pieChart: { width: '40%' },
  pieLegend: { width: '60%' },
  footer: { position: 'absolute', bottom: 30, left: 40, right: 40, flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingTop: 10 },
  footerText: { fontSize: 8, color: '#94a3b8' },
})

interface ExpenseItem {
  id: number
  date: string
  category: string
  description: string
  branch: string
  amount: number
}

interface ExpenseReportData {
  companyName: string
  companyAddress: string
  companyPhone: string
  companyEmail: string
  reportTitle: string
  dateRange: string
  generatedAt: string
  generatedBy: string
  totalExpenses: number
  totalTransactions: number
  averageExpense: number
  highestCategory: string
  expenses: ExpenseItem[]
  categoryBreakdown: { category: string; amount: number; percentage: number }[]
}

const ExpenseReportPDF = ({ data }: { data: ExpenseReportData }) => (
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
          <Text style={styles.summaryCardTitle}>Total Expenses</Text>
          <Text style={styles.summaryCardValue}>${data.totalExpenses.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
          <Text style={styles.summaryCardChange}>Total Outflow</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryCardTitle}>Transactions</Text>
          <Text style={styles.summaryCardValue}>{data.totalTransactions}</Text>
          <Text style={styles.summaryCardChange}>Expense Records</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryCardTitle}>Average</Text>
          <Text style={styles.summaryCardValue}>${data.averageExpense.toFixed(2)}</Text>
          <Text style={styles.summaryCardChange}>Per Transaction</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryCardTitle}>Top Category</Text>
          <Text style={styles.summaryCardValue}>{data.highestCategory}</Text>
          <Text style={styles.summaryCardChange}>Highest Spending</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Expense Details</Text>
      <View>
        <View style={styles.tableHeader}>
          <Text style={[styles.tableHeaderText, styles.colDate]}>Date</Text>
          <Text style={[styles.tableHeaderText, styles.colCategory]}>Category</Text>
          <Text style={[styles.tableHeaderText, styles.colDescription]}>Description</Text>
          <Text style={[styles.tableHeaderText, styles.colBranch]}>Branch</Text>
          <Text style={[styles.tableHeaderText, styles.colAmount]}>Amount</Text>
        </View>
        {data.expenses.map((item, index) => (
          <View key={item.id} style={[styles.tableRow, index % 2 === 1 ? styles.tableRowAlt : {}]}>
            <Text style={[styles.tableCell, styles.colDate]}>{item.date}</Text>
            <Text style={[styles.tableCell, styles.colCategory]}>{item.category}</Text>
            <Text style={[styles.tableCell, styles.colDescription]}>{item.description}</Text>
            <Text style={[styles.tableCell, styles.colBranch]}>{item.branch}</Text>
            <Text style={[styles.tableCellBold, styles.colAmount]}>${item.amount.toFixed(2)}</Text>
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

export default ExpenseReportPDF
export type { ExpenseReportData, ExpenseItem }
