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
-- Table structure for table `permissions`
--

DROP TABLE IF EXISTS `permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `permissions` (
  `permission_id` int unsigned NOT NULL AUTO_INCREMENT,
  `permission_key` varchar(120) NOT NULL,
  `name` varchar(180) NOT NULL,
  `module` varchar(80) NOT NULL,
  `action` varchar(80) NOT NULL,
  `route` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`permission_id`),
  UNIQUE KEY `permissions_permission_key_unique` (`permission_key`)
) ENGINE=InnoDB AUTO_INCREMENT=69 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `permissions`
--

LOCK TABLES `permissions` WRITE;
/*!40000 ALTER TABLE `permissions` DISABLE KEYS */;
INSERT INTO `permissions` VALUES (1,'page_dashboard','Open Dashboard','dashboard','view','/dashboard','2026-02-24 16:52:22'),(2,'page_reports','Open Reports Page','reports','view','/dashboard/reports','2026-02-24 16:52:22'),(3,'page_expenses','Open Expenses Page','expenses','view','/dashboard/expenses','2026-02-24 16:52:22'),(4,'expenses_create','Create Expense','expenses','create','/api/expenses','2026-02-24 16:52:22'),(5,'expenses_edit','Edit Expense','expenses','edit','/api/expenses/:id','2026-02-24 16:52:22'),(6,'expenses_delete','Delete Expense','expenses','delete','/api/expenses/:id','2026-02-24 16:52:22'),(7,'page_employees','Open Employees Page','employees','view','/dashboard/employees','2026-02-24 16:52:22'),(8,'page_branches','Open Branches Page','branches','view','/dashboard/branches','2026-02-24 16:52:22'),(9,'page_permissions','Open Permissions Page','permissions','view','/dashboard/permissions','2026-02-24 16:52:22'),(10,'page_notifications','Open Notifications Page','notifications','view','/dashboard/notifications','2026-02-24 16:52:22'),(11,'page_settings','Open Settings Page','settings','view','/dashboard/settings','2026-02-24 16:52:22'),(12,'dashboard_create','Create Dashboard','dashboard','create','/dashboard','2026-02-24 17:11:05'),(13,'dashboard_edit','Edit Dashboard','dashboard','edit','/dashboard','2026-02-24 17:11:05'),(14,'dashboard_delete','Delete Dashboard','dashboard','delete','/dashboard','2026-02-24 17:11:05'),(15,'reports_create','Create Reports','reports','create','/dashboard/reports','2026-02-24 17:11:05'),(16,'reports_edit','Edit Reports','reports','edit','/dashboard/reports','2026-02-24 17:11:05'),(17,'reports_delete','Delete Reports','reports','delete','/dashboard/reports','2026-02-24 17:11:05'),(18,'page_accountant','Open Purchase Requests Page','accountant','view','/dashboard/accountant','2026-02-24 17:11:05'),(19,'accountant_create','Create Purchase Requests','accountant','create','/dashboard/accountant','2026-02-24 17:11:05'),(20,'accountant_edit','Edit Purchase Requests','accountant','edit','/dashboard/accountant','2026-02-24 17:11:05'),(21,'accountant_delete','Delete Purchase Requests','accountant','delete','/dashboard/accountant','2026-02-24 17:11:05'),(22,'page_sales','Open Sales Page','sales','view','/dashboard/sales','2026-02-24 17:11:05'),(23,'sales_create','Create Sales','sales','create','/dashboard/sales','2026-02-24 17:11:05'),(24,'sales_edit','Edit Sales','sales','edit','/dashboard/sales','2026-02-24 17:11:05'),(25,'sales_delete','Delete Sales','sales','delete','/dashboard/sales','2026-02-24 17:11:05'),(26,'page_products','Open Products Page','products','view','/dashboard/products','2026-02-24 17:11:05'),(27,'products_create','Create Products','products','create','/dashboard/products','2026-02-24 17:11:05'),(28,'products_edit','Edit Products','products','edit','/dashboard/products','2026-02-24 17:11:05'),(29,'products_delete','Delete Products','products','delete','/dashboard/products','2026-02-24 17:11:05'),(30,'page_suppliers','Open Suppliers Page','suppliers','view','/dashboard/suppliers','2026-02-24 17:11:05'),(31,'suppliers_create','Create Suppliers','suppliers','create','/dashboard/suppliers','2026-02-24 17:11:05'),(32,'suppliers_edit','Edit Suppliers','suppliers','edit','/dashboard/suppliers','2026-02-24 17:11:05'),(33,'suppliers_delete','Delete Suppliers','suppliers','delete','/dashboard/suppliers','2026-02-24 17:11:05'),(34,'page_inventory','Open Inventory Page','inventory','view','/dashboard/inventory','2026-02-24 17:11:05'),(35,'inventory_create','Create Inventory','inventory','create','/dashboard/inventory','2026-02-24 17:11:05'),(36,'inventory_edit','Edit Inventory','inventory','edit','/dashboard/inventory','2026-02-24 17:11:05'),(37,'inventory_delete','Delete Inventory','inventory','delete','/dashboard/inventory','2026-02-24 17:11:05'),(38,'employees_create','Create Employees','employees','create','/dashboard/employees','2026-02-24 17:11:05'),(39,'employees_edit','Edit Employees','employees','edit','/dashboard/employees','2026-02-24 17:11:05'),(40,'employees_delete','Delete Employees','employees','delete','/dashboard/employees','2026-02-24 17:11:05'),(41,'branches_create','Create Branches','branches','create','/dashboard/branches','2026-02-24 17:11:05'),(42,'branches_edit','Edit Branches','branches','edit','/dashboard/branches','2026-02-24 17:11:05'),(43,'branches_delete','Delete Branches','branches','delete','/dashboard/branches','2026-02-24 17:11:05'),(44,'permissions_create','Create Permissions','permissions','create','/dashboard/permissions','2026-02-24 17:11:05'),(45,'permissions_edit','Edit Permissions','permissions','edit','/dashboard/permissions','2026-02-24 17:11:05'),(46,'permissions_delete','Delete Permissions','permissions','delete','/dashboard/permissions','2026-02-24 17:11:05'),(47,'notifications_create','Create Notifications','notifications','create','/dashboard/notifications','2026-02-24 17:11:05'),(48,'notifications_edit','Edit Notifications','notifications','edit','/dashboard/notifications','2026-02-24 17:11:05'),(49,'notifications_delete','Delete Notifications','notifications','delete','/dashboard/notifications','2026-02-24 17:11:05'),(50,'page_ideas','Open Ideas & Plans Page','ideas','view','/dashboard/ideas','2026-02-24 17:11:05'),(51,'ideas_create','Create Ideas & Plans','ideas','create','/dashboard/ideas','2026-02-24 17:11:05'),(52,'ideas_edit','Edit Ideas & Plans','ideas','edit','/dashboard/ideas','2026-02-24 17:11:05'),(53,'ideas_delete','Delete Ideas & Plans','ideas','delete','/dashboard/ideas','2026-02-24 17:11:05'),(54,'settings_create','Create Settings','settings','create','/dashboard/settings','2026-02-24 17:11:05'),(55,'settings_edit','Edit Settings','settings','edit','/dashboard/settings','2026-02-24 17:11:05'),(56,'settings_delete','Delete Settings','settings','delete','/dashboard/settings','2026-02-24 17:11:05'),(57,'page_procurement','Open Purchase Workflow Page','procurement','view','/dashboard/purchase-requests','2026-04-01 15:48:15'),(58,'procurement_create','Create Purchase Workflow Records','procurement','create','/api/purchase-requests','2026-04-01 15:48:15'),(59,'procurement_edit','Edit Purchase Workflow Records','procurement','edit','/api/purchase-requests/:id','2026-04-01 15:48:15'),(60,'procurement_delete','Delete Purchase Workflow','procurement','delete','/dashboard/purchase-requests','2026-04-01 16:05:25'),(61,'page_audit_logs','Open Audit Logs Page','audit_logs','view','/dashboard/audit-logs','2026-04-11 13:10:01'),(62,'audit_logs_create','Create Audit Logs','audit_logs','create','/dashboard/audit-logs','2026-04-11 13:10:01'),(63,'audit_logs_edit','Edit Audit Logs','audit_logs','edit','/dashboard/audit-logs','2026-04-11 13:10:01'),(64,'audit_logs_delete','Delete Audit Logs','audit_logs','delete','/dashboard/audit-logs','2026-04-11 13:10:01'),(65,'page_login_history','Open Login History Page','login_history','view','/dashboard/login-history','2026-04-11 13:10:01'),(66,'login_history_create','Create Login History','login_history','create','/dashboard/login-history','2026-04-11 13:10:01'),(67,'login_history_edit','Edit Login History','login_history','edit','/dashboard/login-history','2026-04-11 13:10:01'),(68,'login_history_delete','Delete Login History','login_history','delete','/dashboard/login-history','2026-04-11 13:10:01');
/*!40000 ALTER TABLE `permissions` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-04-16 18:50:42
