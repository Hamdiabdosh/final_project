/**
 * Communication Service
 * Handles deep links for Email, SMS, Telegram
 * 
 * Deep links work without external API:
 * - Email: Opens default mail client
 * - SMS: Opens default SMS app (mobile) or web SMS
 * - Telegram: Opens Telegram app or web
 */

const db = require('../config/database');

/**
 * Generate deep link for communication channel
 */
const generateDeepLink = (channel, contact, message, subject = '') => {
  const encodedMessage = encodeURIComponent(message);
  const encodedSubject = encodeURIComponent(subject);
  
  switch (channel.toLowerCase()) {
    case 'email':
      // mailto: opens default email client
      return {
        type: 'email',
        url: `mailto:${contact}?subject=${encodedSubject}&body=${encodedMessage}`,
        display: `Email ${contact}`
      };
      
    case 'sms':
    case 'smsto':
      // Works on mobile - opens SMS app
      // Format: smsto:phonenumber:messagebody
      const cleanPhone = contact.replace(/[\s\-\(\)]/g, '');
      return {
        type: 'sms',
        url: `sms:${cleanPhone}:${encodedMessage}`,
        // Alternative for web
        webUrl: `https://web.sms.to/${cleanPhone}`,
        display: `SMS ${contact}`
      };
      
    case 'whatsapp':
      //wa.me works on mobile and desktop web
      const waPhone = contact.replace(/[\s\-\(\)]/g, '');
      return {
        type: 'whatsapp',
        url: `https://wa.me/${waPhone}?text=${encodedMessage}`,
        appUrl: `whatsapp://send?phone=${waPhone}&text=${encodedMessage}`,
        display: `WhatsApp ${contact}`
      };
      
    case 'telegram':
      // Check if it's a username or chat ID
      if (contact.startsWith('-') || contact.match(/^\d+$/)) {
        // It's a chat ID
        return {
          type: 'telegram',
          url: `https://t.me/${contact}`,
          display: `Telegram Chat`
        };
      } else {
        // It's a username
        return {
          type: 'telegram',
          url: `https://t.me/${contact}`,
          display: `Telegram @${contact}`
        };
      }
      
    default:
      return null;
  }
};

/**
 * Format message for supplier communication
 */
const formatSupplierMessage = (supplier, purchaseRequest, type = 'general') => {
  const prNumber = purchaseRequest.request_number || 'N/A';
  const items = purchaseRequest.items || [];
  const itemList = items.map(i => `- ${i.product_name}: ${i.requested_quantity} units`).join('\n');
  
  const messages = {
    order_confirmation: `Hello ${supplier.contact_person || supplier.name},\n\nYour Purchase Order ${prNumber} is ready.\n\nItems:\n${itemList}\n\nPlease confirm delivery date.\n\nBest regards,\nProcurement Team`,
    
    payment_received: `Hello ${supplier.contact_person || supplier.name},\n\nPayment received for ${prNumber}.\n\nAmount: ETB ${purchaseRequest.grand_total}\n\nDelivery expected by: ${purchaseRequest.delivery_date || 'TBD'}\n\nBest regards,\nProcurement Team`,
    
    delivery_reminder: `Hello ${supplier.contact_person || supplier.name},\n\nThis is a reminder for delivery of ${prNumber}.\n\nPlease confirm delivery schedule.\n\nBest regards,\nProcurement Team`,
    
    general: `Hello ${supplier.contact_person || supplier.name},\n\nRegarding Purchase Order ${prNumber}.\n\n${purchaseRequest.notes || ''}\n\nBest regards,\nProcurement Team`
  };
  
  return messages[type] || messages.general;
};

/**
 * Save communication log
 */
const logCommunication = async (purchaseRequestId, channel, message, sentBy, recipient, status = 'sent') => {
  try {
    await db('purchase_request_communications').insert({
      purchase_request_id: purchaseRequestId,
      channel,
      message,
      sent_by: sentBy,
      supplier_contact: recipient,
      status,
      sent_at: db.fn.now(),
      created_at: db.fn.now()
    });
  } catch (error) {
    console.error('Error logging communication:', error);
  }
};

/**
 * Get communication history for a purchase request
 */
const getCommunicationHistory = async (purchaseRequestId) => {
  const communications = await db('purchase_request_communications')
    .where('purchase_request_id', purchaseRequestId)
    .orderBy('sent_at', 'desc');
  return communications;
};

/**
 * Get supplier's preferred communication methods
 */
const getSupplierChannels = async (supplierId) => {
  const supplier = await db('suppliers')
    .where('supplier_id', supplierId)
    .first();
  
  if (!supplier) return [];
  
  const channels = [];
  
  if (supplier.email) {
    channels.push({ channel: 'email', contact: supplier.email, label: 'Email' });
  }
  
  if (supplier.phone) {
    channels.push({ channel: 'sms', contact: supplier.phone, label: 'SMS' });
    channels.push({ channel: 'whatsapp', contact: supplier.phone, label: 'WhatsApp' });
  }
  
  if (supplier.telegram_chat_id) {
    channels.push({ channel: 'telegram', contact: supplier.telegram_chat_id, label: 'Telegram' });
  }
  
  // Sort by preference
  return channels.sort((a, b) => {
    const pref = ['email', 'whatsapp', 'telegram', 'sms'];
    return pref.indexOf(a.channel) - pref.indexOf(b.channel);
  });
};

module.exports = {
  generateDeepLink,
  formatSupplierMessage,
  logCommunication,
  getCommunicationHistory,
  getSupplierChannels
};
