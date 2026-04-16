const knex = require('../config/database');

// Create a new issue report when stock is received
exports.createIssueReport = async (req, res) => {
  try {
    const { 
      shipmentId,
      purchaseOrderId,
      supplier,
      receivedBy,
      receivedAt,
      items,
      totalDamaged,
      totalExpired,
      supplierDamageLoss,
      warehouseDamageLoss,
      expiredLoss,
      totalLossValue
    } = req.body;

    // Generate report ID
    const reportId = `RPT-${Date.now().toString().slice(-6)}`;

    // Create the report
    const report = await knex('issue_reports').insert({
      id: reportId,
      shipment_id: shipmentId,
      purchase_order_id: purchaseOrderId,
      supplier,
      received_by: receivedBy,
      received_at: receivedAt,
      total_damaged: totalDamaged,
      total_expired: totalExpired,
      supplier_damage_loss: supplierDamageLoss,
      warehouse_damage_loss: warehouseDamageLoss,
      expired_loss: expiredLoss,
      total_loss_value: totalLossValue
    }).returning('*');

    // Create issue items
    if (items && items.length > 0) {
      for (const item of items) {
        await knex('issue_items').insert({
          report_id: reportId,
          product_id: item.productId,
          product_name: item.productName,
          category: item.category,
          damaged_quantity: item.damagedQuantity,
          expired_quantity: item.expiredQuantity,
          damage_type: item.damageType || 'supplier',
          returnable: item.returnable !== false, // Default true for supplier damage
          unit_cost: item.unitCost,
          total_value: item.totalValue,
          reason: item.notes
        });
      }
    }

    res.status(201).json({
      success: true,
      message: 'Issue report created successfully',
      data: report[0]
    });
  } catch (error) {
    console.error('Error creating issue report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create issue report',
      error: error.message
    });
  }
};

// Get all issue reports
exports.getAllIssueReports = async (req, res) => {
  try {
    const { status, sentToAccountant } = req.query;

    let query = knex('issue_reports')
      .leftJoin('users', 'issue_reports.received_by', 'users.id')
      .select(
        'issue_reports.*',
        'users.name as received_by_name'
      )
      .orderBy('issue_reports.created_at', 'desc');

    if (sentToAccountant !== undefined) {
      query = query.where('sent_to_accountant', sentToAccountant === 'true');
    }

    const reports = await query;

    // Get items for each report
    for (const report of reports) {
      report.items = await knex('issue_items')
        .where('report_id', report.id)
        .select('*');
    }

    res.json({
      success: true,
      data: reports
    });
  } catch (error) {
    console.error('Error fetching issue reports:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch issue reports',
      error: error.message
    });
  }
};

// Get single issue report
exports.getIssueReport = async (req, res) => {
  try {
    const { id } = req.params;

    const report = await knex('issue_reports')
      .leftJoin('users', 'issue_reports.received_by', 'users.id')
      .where('issue_reports.id', id)
      .select(
        'issue_reports.*',
        'users.name as received_by_name'
      )
      .first();

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Issue report not found'
      });
    }

    // Get items
    report.items = await knex('issue_items')
      .where('report_id', id)
      .select('*');

    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    console.error('Error fetching issue report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch issue report',
      error: error.message
    });
  }
};

// Send issue report to accountant via message
exports.sendToAccountant = async (req, res) => {
  try {
    const { reportId, accountantId, senderId } = req.body;

    // Get the report
    const report = await knex('issue_reports')
      .where('id', reportId)
      .first();

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Issue report not found'
      });
    }

    // Get items
    const items = await knex('issue_items')
      .where('report_id', reportId)
      .select('*');

    // Build message content
    const messageContent = JSON.stringify({
      reportId: report.id,
      shipmentId: report.shipment_id,
      supplier: report.supplier,
      receivedAt: report.received_at,
      items: items.map(item => ({
        productName: item.product_name,
        category: item.category,
        damagedQuantity: item.damaged_quantity,
        expiredQuantity: item.expired_quantity,
        damageType: item.damage_type,
        returnable: item.returnable,
        unitCost: item.unit_cost,
        totalValue: item.total_value,
        reason: item.reason
      })),
      summary: {
        supplierDamageLoss: report.supplier_damage_loss,
        warehouseDamageLoss: report.warehouse_damage_loss,
        expiredLoss: report.expired_loss,
        totalLoss: report.total_loss_value,
        returnableItems: items.filter(i => i.returnable).length
      }
    });

    // Create message
    const subject = `Issue Report: ${report.purchase_order_id} - Loss: $${report.total_loss_value}`;
    
    const message = await knex('messages').insert({
      sender_id: senderId,
      receiver_id: accountantId,
      subject: subject,
      message: messageContent,
      message_type: 'issue_report',
      reference_id: report.id,
      total_loss_value: report.total_loss_value,
      supplier_damage_loss: report.supplier_damage_loss,
      warehouse_damage_loss: report.warehouse_damage_loss,
      expired_loss: report.expired_loss,
      status: 'unread'
    }).returning('message_id');

    // Update report
    await knex('issue_reports')
      .where('id', reportId)
      .update({
        sent_to_accountant: true,
        sent_at: knex.fn.now(),
        message_id: message[0].message_id
      });

    res.json({
      success: true,
      message: 'Issue report sent to accountant successfully',
      data: {
        messageId: message[0].message_id,
        subject
      }
    });
  } catch (error) {
    console.error('Error sending issue report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send issue report',
      error: error.message
    });
  }
};

// Update issue report
exports.updateIssueReport = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    await knex('issue_reports')
      .where('id', id)
      .update({
        ...updates,
        updated_at: knex.fn.now()
      });

    const report = await knex('issue_reports')
      .where('id', id)
      .first();

    res.json({
      success: true,
      message: 'Issue report updated successfully',
      data: report
    });
  } catch (error) {
    console.error('Error updating issue report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update issue report',
      error: error.message
    });
  }
};

// Mark report as resolved
exports.resolveReport = async (req, res) => {
  try {
    const { id } = req.params;
    const { resolvedBy } = req.body;

    await knex('issue_reports')
      .where('id', id)
      .update({
        resolved: true,
        resolved_at: knex.fn.now(),
        resolved_by: resolvedBy
      });

    res.json({
      success: true,
      message: 'Issue report marked as resolved'
    });
  } catch (error) {
    console.error('Error resolving issue report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to resolve issue report',
      error: error.message
    });
  }
};
