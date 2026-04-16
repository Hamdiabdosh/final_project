/**
 * Purchase Requests Routes
 */

const express = require('express');
const router = express.Router();
const purchaseRequestController = require('../controllers/purchaseRequestController');
const { verifyToken } = require('../middleware/authMiddleware');
const { uploadSingle } = require('../middleware/uploadMiddleware');

// All routes require authentication
router.use(verifyToken);

// Purchase Request CRUD
router.get('/', purchaseRequestController.getAllPurchaseRequests);
router.get('/:id', purchaseRequestController.getPurchaseRequestById);
router.post('/', purchaseRequestController.createPurchaseRequest);
router.put('/:id', purchaseRequestController.updatePurchaseRequest);

// Purchase Request Item CRUD
router.put('/:id/items/:itemId', purchaseRequestController.updatePurchaseRequestItem);

// Workflow actions
router.put('/:id/verify', purchaseRequestController.verifyPurchaseRequest);
router.put('/:id/approve', purchaseRequestController.approvePurchaseRequest);
router.put('/:id/deny', purchaseRequestController.denyPurchaseRequest);
router.put('/:id/request-discussion', purchaseRequestController.requestDiscussion);
router.put('/:id/start-negotiation', purchaseRequestController.startNegotiation);
router.put('/:id/create-po', purchaseRequestController.createPO);
router.put('/:id/record-advance', purchaseRequestController.recordAdvancePayment);
router.put('/:id/set-delivery-schedule', purchaseRequestController.setDeliverySchedule);
router.put('/:id/mark-delivered', purchaseRequestController.markDelivered);
router.put('/:id/start-inspection', purchaseRequestController.startInspection);
router.put('/:id/propose-damage-resolution', purchaseRequestController.proposeDamageResolution);
router.put('/:id/approve-damage-resolution', purchaseRequestController.approveDamageResolution);
router.put('/:id/reconcile', purchaseRequestController.reconcileRequest);
router.put('/:id/final-payment', purchaseRequestController.postFinalPayment);
router.put('/:id/propose-selling-price', purchaseRequestController.proposeSellingPrice);
router.put('/:id/approve-selling-price', purchaseRequestController.approveSellingPrice);
router.put('/:id/purchase-complete', purchaseRequestController.purchaseComplete);
router.put('/:id/ready-to-receive', purchaseRequestController.readyToReceive);
router.put('/:id/close', purchaseRequestController.closePurchaseRequest);
router.put('/:id/cancel', purchaseRequestController.cancelPurchaseRequest);

// Payment evidence upload
router.post('/:id/payment-evidence', uploadSingle, purchaseRequestController.uploadPaymentEvidence);

// Get inspection data for a purchase request
router.get('/:id/inspection', purchaseRequestController.getInspectionData);
router.get('/:id/history', purchaseRequestController.getPurchaseRequestHistory);
router.get('/:id/communications', purchaseRequestController.getPurchaseRequestCommunications);
router.post('/:id/communications/send', purchaseRequestController.sendPurchaseRequestCommunication);
router.put('/:id/communications/:communicationId/reply', purchaseRequestController.recordSupplierCommunicationReply);

// Internal Chatter/Messages
router.get('/:id/messages', purchaseRequestController.getPurchaseRequestMessages);
router.post('/:id/messages', purchaseRequestController.addPurchaseRequestMessage);
router.delete('/:id/messages/:messageId', purchaseRequestController.deletePurchaseRequestMessage);

// Price Decision
router.get('/:id/price-decision', purchaseRequestController.getPriceDecision);
router.post('/:id/price-decision/suggest', purchaseRequestController.suggestPriceDecision);
router.put('/:id/price-decision/approve', purchaseRequestController.approvePriceDecision);
router.put('/:id/price-decision/reject', purchaseRequestController.rejectPriceDecision);
router.put('/:id/price-decision/reopen', purchaseRequestController.reopenPriceDecision);

// Supplier Offers
router.get('/:id/offers', purchaseRequestController.getSupplierOffers);
router.post('/:id/offers', purchaseRequestController.createSupplierOffer);
router.put('/:id/offers/:offerId/accept', purchaseRequestController.acceptSupplierOffer);
router.put('/:id/offers/:offerId/reject', purchaseRequestController.rejectSupplierOffer);

// RFQ (Request for Quote)
router.get('/:id/rfq', purchaseRequestController.getRFQ);
router.post('/:id/rfq', purchaseRequestController.createRFQ);
router.put('/:id/rfq/send', purchaseRequestController.sendRFQ);

// Price Review Request
// Global price review for Accountant dashboard (must come BEFORE :id routes)
router.get('/price-reviews/pending', purchaseRequestController.getAllPendingPriceReviews);
router.get('/:id/price-review', purchaseRequestController.getPriceReviewRequests);
router.post('/:id/price-review', purchaseRequestController.createPriceReviewRequest);
router.put('/:id/price-review/:reviewId/accountant-review', purchaseRequestController.accountantReviewPrice);
router.put('/:id/price-review/:reviewId/manager-approve', purchaseRequestController.managerApprovePrice);
router.put('/:id/price-review/:reviewId/reject', purchaseRequestController.rejectPriceReview);

module.exports = router;
