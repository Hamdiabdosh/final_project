import React from 'react'
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from '@react-pdf/renderer'

// Register fonts (using default fonts for simplicity)
Font.register({
  family: 'Helvetica',
  fonts: [
    { src: 'https://fonts.gstatic.com/s/roboto/v20/KFOmCnqEu92Fr1Mu4mxK.woff2' },
  ],
})

// Define styles
const styles = StyleSheet.create({
  page: {
    flexDirection: 'column',
    backgroundColor: '#FFFFFF',
    padding: 40,
    fontFamily: 'Helvetica',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    borderBottomWidth: 2,
    borderBottomColor: '#1e40af',
    paddingBottom: 15,
  },
  companyInfo: {
    flexDirection: 'column',
  },
  companyName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1e40af',
    marginBottom: 4,
  },
  companyDetails: {
    fontSize: 9,
    color: '#64748b',
  },
  reportInfo: {
    flexDirection: 'column',
    alignItems: 'flex-end',
  },
  reportTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 4,
  },
  reportDate: {
    fontSize: 9,
    color: '#64748b',
    marginBottom: 2,
  },
  pageNumber: {
    fontSize: 9,
    color: '#64748b',
  },
  summarySection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 10,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 6,
    borderLeftWidth: 3,
    borderLeftColor: '#1e40af',
  },
  summaryCardTitle: {
    fontSize: 9,
    color: '#64748b',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  summaryCardValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  summaryCardChange: {
    fontSize: 8,
    color: '#10b981',
    marginTop: 2,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#1e40af',
    padding: 10,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    marginBottom: 2,
  },
  tableHeaderText: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
  tableRow: {
    flexDirection: 'row',
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  tableRowAlt: {
    backgroundColor: '#f8fafc',
  },
  tableCell: {
    fontSize: 9,
    color: '#334155',
  },
  tableCellBold: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  colSku: { width: '15%' },
  colProduct: { width: '30%' },
  colCategory: { width: '15%' },
  colQty: { width: '12%', textAlign: 'right' },
  colPrice: { width: '14%', textAlign: 'right' },
  colValue: { width: '14%', textAlign: 'right' },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 40,
    right: 40,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 10,
  },
  footerText: {
    fontSize: 8,
    color: '#94a3b8',
  },
  logoPlaceholder: {
    width: 50,
    height: 50,
    backgroundColor: '#1e40af',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 10,
    marginTop: 15,
  },
})

// Define types for report data
interface StockItem {
  id: number
  sku: string
  product_name: string
  category: string
  quantity_on_hand: number
  unit_cost: number
  unit_price: number
  reorder_level: number
  last_updated: string
}

interface StockSummaryData {
  companyName: string
  companyAddress: string
  companyPhone: string
  companyEmail: string
  reportTitle: string
  dateRange: string
  generatedAt: string
  generatedBy: string
  totalProducts: number
  totalQuantity: number
  totalValue: number
  lowStockItems: number
  topProducts: StockItem[]
  allProducts: StockItem[]
}

// PDF Document Component
const StockSummaryPDF = ({ data }: { data: StockSummaryData }) => (
  <Document>
    <Page size="A4" style={styles.page}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={styles.logoPlaceholder}>
            <Text style={styles.logoText}>BH</Text>
          </View>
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

      {/* Summary Cards */}
      <View style={styles.summarySection}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryCardTitle}>Total Products</Text>
          <Text style={styles.summaryCardValue}>{data.totalProducts.toLocaleString()}</Text>
          <Text style={styles.summaryCardChange}>Active SKUs</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryCardTitle}>Total Quantity</Text>
          <Text style={styles.summaryCardValue}>{data.totalQuantity.toLocaleString()}</Text>
          <Text style={styles.summaryCardChange}>Units in Stock</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryCardTitle}>Total Value</Text>
          <Text style={styles.summaryCardValue}>${data.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
          <Text style={styles.summaryCardChange}>Inventory Value</Text>
        </View>
        <View style={[styles.summaryCard, { borderLeftColor: data.lowStockItems > 0 ? '#ef4444' : '#10b981' }]}>
          <Text style={styles.summaryCardTitle}>Low Stock Items</Text>
          <Text style={[styles.summaryCardValue, { color: data.lowStockItems > 0 ? '#ef4444' : '#1e293b' }]}>
            {data.lowStockItems}
          </Text>
          <Text style={styles.summaryCardChange}>Below Reorder Level</Text>
        </View>
      </View>

      {/* Top Moving Products */}
      <Text style={styles.sectionTitle}>Top Products by Quantity</Text>
      <View>
        <View style={styles.tableHeader}>
          <Text style={[styles.tableHeaderText, styles.colSku]}>SKU</Text>
          <Text style={[styles.tableHeaderText, styles.colProduct]}>Product Name</Text>
          <Text style={[styles.tableHeaderText, styles.colCategory]}>Category</Text>
          <Text style={[styles.tableHeaderText, styles.colQty]}>Qty</Text>
          <Text style={[styles.tableHeaderText, styles.colPrice]}>Unit Cost</Text>
          <Text style={[styles.tableHeaderText, styles.colValue]}>Total Value</Text>
        </View>
        {data.topProducts.slice(0, 5).map((item, index) => (
          <View key={item.id} style={[styles.tableRow, index % 2 === 1 ? styles.tableRowAlt : {}]}>
            <Text style={[styles.tableCellBold, styles.colSku]}>{item.sku}</Text>
            <Text style={[styles.tableCell, styles.colProduct]}>{item.product_name}</Text>
            <Text style={[styles.tableCell, styles.colCategory]}>{item.category}</Text>
            <Text style={[styles.tableCell, styles.colQty]}>{item.quantity_on_hand.toLocaleString()}</Text>
            <Text style={[styles.tableCell, styles.colPrice]}>${item.unit_cost.toFixed(2)}</Text>
            <Text style={[styles.tableCellBold, styles.colValue]}>${(item.quantity_on_hand * item.unit_cost).toFixed(2)}</Text>
          </View>
        ))}
      </View>

      {/* Complete Inventory Table */}
      <Text style={styles.sectionTitle}>Complete Inventory Listing</Text>
      <View>
        <View style={styles.tableHeader}>
          <Text style={[styles.tableHeaderText, styles.colSku]}>SKU</Text>
          <Text style={[styles.tableHeaderText, styles.colProduct]}>Product Name</Text>
          <Text style={[styles.tableHeaderText, styles.colCategory]}>Category</Text>
          <Text style={[styles.tableHeaderText, styles.colQty]}>Qty</Text>
          <Text style={[styles.tableHeaderText, styles.colPrice]}>Unit Price</Text>
          <Text style={[styles.tableHeaderText, styles.colValue]}>Total Value</Text>
        </View>
        {data.allProducts.map((item, index) => (
          <View key={item.id} style={[styles.tableRow, index % 2 === 1 ? styles.tableRowAlt : {}]}>
            <Text style={[styles.tableCellBold, styles.colSku]}>{item.sku}</Text>
            <Text style={[styles.tableCell, styles.colProduct]}>{item.product_name}</Text>
            <Text style={[styles.tableCell, styles.colCategory]}>{item.category}</Text>
            <Text style={[styles.tableCell, styles.colQty]}>{item.quantity_on_hand.toLocaleString()}</Text>
            <Text style={[styles.tableCell, styles.colPrice]}>${item.unit_price.toFixed(2)}</Text>
            <Text style={[styles.tableCellBold, styles.colValue]}>${(item.quantity_on_hand * item.unit_price).toFixed(2)}</Text>
          </View>
        ))}
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>Generated by: {data.generatedBy}</Text>
        <Text style={styles.footerText}>BizHub Inventory Management System</Text>
        <Text style={styles.footerText}>© {new Date().getFullYear()} All Rights Reserved</Text>
      </View>
    </Page>
  </Document>
)

export default StockSummaryPDF

export type { StockSummaryData, StockItem }
