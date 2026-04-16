-- MySQL dump 10.13  Distrib 8.0.41, for Win64 (x86_64)
--
-- Host: localhost    Database: sami_general_trading
-- ------------------------------------------------------
-- Server version	8.0.41

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `knex_migrations`
--

DROP TABLE IF EXISTS `knex_migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `knex_migrations` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) DEFAULT NULL,
  `batch` int DEFAULT NULL,
  `migration_time` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=73 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `knex_migrations`
--

LOCK TABLES `knex_migrations` WRITE;
/*!40000 ALTER TABLE `knex_migrations` DISABLE KEYS */;
INSERT INTO `knex_migrations` VALUES (1,'20251129130117_create_users_table.js',1,'2026-02-24 16:38:14'),(2,'20260225000000_create_suppliers_table.js',2,'2026-03-02 06:14:51'),(3,'20260225000001_add_deleted_columns_to_suppliers.js',3,'2026-03-02 06:24:45'),(4,'20260225000002_fix_supplier_id_autoincrement.js',4,'2026-03-02 06:36:30'),(5,'20260226000000_create_product_stock_table.js',5,'2026-03-02 07:17:18'),(6,'20260226000001_add_image_and_quantity_limits.js',6,'2026-03-02 07:54:57'),(7,'20260226000002_create_categories_table.js',7,'2026-03-02 07:56:12'),(8,'20260305000001_add_branch_id_to_variants.js',8,'2026-03-07 09:10:56'),(9,'20260308000000_create_customers_table.js',9,'2026-03-08 08:16:19'),(10,'20260308000001_add_customer_id_to_sales.js',10,'2026-03-08 08:17:17'),(11,'20260308000002_add_sales_columns.js',11,'2026-03-08 08:19:20'),(12,'20251129150444_create_products_table.js',12,'2026-03-29 15:18:32'),(13,'20251129161627_add_image_to_products_table.js',13,'2026-03-29 15:18:59'),(14,'20251129162816_change_image_column_to_longtext.js',13,'2026-03-29 15:18:59'),(15,'20251129163019_change_image_to_longtext_v2.js',13,'2026-03-29 15:19:00'),(16,'20251129170445_create_expenses_table.js',13,'2026-03-29 15:19:00'),(17,'20251130120000_create_sales_table.js',13,'2026-03-29 15:19:00'),(18,'20251130120001_create_sales_items_table.js',14,'2026-03-29 15:19:27'),(19,'20251201000000_update_users_table_schema.js',14,'2026-03-29 15:19:27'),(20,'20251203150000_fix_ideas_created_by_fk.js',15,'2026-03-29 15:19:58'),(21,'20251204000001_create_purchase_requests_table.js',15,'2026-03-29 15:19:58'),(22,'20251204000002_create_purchase_request_items_table.js',15,'2026-03-29 15:19:58'),(23,'20251204000003_create_stock_receipts_table.js',15,'2026-03-29 15:19:58'),(24,'20251204000004_create_stock_receipt_items_table.js',15,'2026-03-29 15:19:58'),(25,'20251204000005_add_message_type_columns.js',15,'2026-03-29 15:19:58'),(26,'20251204000006_create_issue_items_table.js',16,'2026-04-01 12:31:06'),(27,'20251204000007_create_issue_reports_table.js',17,'2026-04-01 12:31:35'),(28,'20260224000000_create_branches_table.js',17,'2026-04-01 12:31:35'),(29,'20260224000001_fix_branches_branch_id_autoincrement.js',18,'2026-04-01 15:48:15'),(30,'20260224000002_create_user_permissions_table.js',18,'2026-04-01 15:48:15'),(31,'20260224000003_create_permissions_table.js',18,'2026-04-01 15:48:15'),(32,'20260303000000_create_product_attributes_table.js',18,'2026-04-01 15:48:15'),(33,'20260303000001_create_product_attribute_values_table.js',18,'2026-04-01 15:48:15'),(34,'20260303000002_create_product_variants_table.js',18,'2026-04-01 15:48:15'),(35,'20260303000003_create_product_variant_attributes_table.js',18,'2026-04-01 15:48:16'),(36,'20260304000000_create_inventory_movements_table.js',18,'2026-04-01 15:48:16'),(37,'20260304000000_fix_stock_id_autoincrement.js',18,'2026-04-01 15:48:16'),(38,'20260304000001_create_variant_stock_table.js',18,'2026-04-01 15:48:17'),(39,'20260305000000_add_variant_stock_columns.js',19,'2026-04-01 15:48:49'),(40,'20260307000000_add_variant_id_to_sales_items.js',19,'2026-04-01 15:48:50'),(41,'20260308000002_add_tax_to_purchase_requests.js',20,'2026-04-01 15:49:19'),(42,'20260308000003_add_customer_type_to_sales.js',20,'2026-04-01 15:49:19'),(43,'20260308000004_fix_sales_autoincrement.js',20,'2026-04-01 15:49:19'),(44,'20260308010000_add_expiry_date_to_product_variants.js',20,'2026-04-01 15:49:19'),(45,'20260310000000_cleanup_variant_stock_and_add_inventory_movement_indexes.js',20,'2026-04-01 15:49:19'),(46,'20260310000001_add_inventory_movement_created_at_index.js',20,'2026-04-01 15:49:19'),(47,'20260310000002_add_unit_cost_to_inventory_movements.js',20,'2026-04-01 15:49:19'),(48,'20260310000003_add_variant_id_to_purchase_and_receipt_items.js',20,'2026-04-01 15:49:20'),(49,'20260329000000_add_product_lifecycle_and_variant_signature.js',20,'2026-04-01 15:49:20'),(50,'20260401000000_add_procurement_role_to_users.js',20,'2026-04-01 15:49:20'),(51,'20260401010000_replace_super_admin_with_manager.js',21,'2026-04-01 16:01:12'),(52,'20260402100000_upgrade_purchase_flow_v2.js',22,'2026-04-02 07:08:05'),(53,'20260403000000_add_received_at_to_stock_receipts.js',23,'2026-04-03 06:26:48'),(54,'20260403090000_fix_stock_receipts_status_enum.js',24,'2026-04-03 06:57:08'),(55,'20260411090000_add_purchase_requests_branch_index.js',25,'2026-04-11 10:48:00'),(56,'20260411103000_create_purchase_request_communications_table.js',26,'2026-04-11 10:48:56'),(57,'20260417000000_add_communication_fields.js',27,'2026-04-14 06:02:18'),(58,'20260418000000_add_image_to_purchase_request_items.js',28,'2026-04-14 06:04:05'),(59,'20260412000000_create_inventory_transfers_table.js',29,'2026-04-14 09:08:05'),(60,'20260412000001_create_inventory_transfer_items_table.js',30,'2026-04-14 17:40:23'),(61,'20260413000000_add_supplier_tax_and_contact_fields.js',30,'2026-04-14 17:40:24'),(62,'20260414000000_add_payment_enhancement_fields.js',31,'2026-04-16 09:30:38'),(63,'20260415000000_add_transfer_approval_workflow.js',31,'2026-04-16 09:30:38'),(64,'20260416000000_create_dashboard_widget_settings.js',31,'2026-04-16 09:30:39'),(65,'20260419000000_add_budget_approved_column.js',31,'2026-04-16 09:30:39'),(66,'20260420000000_create_purchase_request_messages.js',31,'2026-04-16 09:30:39'),(67,'20260421000000_create_price_decision_table.js',32,'2026-04-16 09:32:33'),(68,'20260422000000_create_supplier_offers_table.js',33,'2026-04-16 09:33:16'),(69,'20260423000000_create_rfq_and_price_review_tables.js',34,'2026-04-16 09:34:46'),(70,'20260424000000_add_damage_resolution_fields.js',34,'2026-04-16 09:34:47'),(71,'20260425000000_add_selling_price_fields.js',34,'2026-04-16 09:34:47'),(72,'20260426000000_add_tiered_pricing_to_supplier_offers.js',35,'2026-04-16 13:53:41');
/*!40000 ALTER TABLE `knex_migrations` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-04-16 18:50:39
