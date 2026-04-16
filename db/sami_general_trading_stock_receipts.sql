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
-- Table structure for table `stock_receipts`
--

DROP TABLE IF EXISTS `stock_receipts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_receipts` (
  `stock_receipt_id` int NOT NULL AUTO_INCREMENT,
  `receipt_number` varchar(50) NOT NULL,
  `purchase_request_id` int DEFAULT NULL,
  `supplier_id` int DEFAULT NULL,
  `branch_id` int NOT NULL,
  `status` enum('pending_inspection','inspected','accepted','partially_accepted','rejected') DEFAULT 'pending_inspection',
  `inspected_at` timestamp NULL DEFAULT NULL,
  `completed_at` timestamp NULL DEFAULT NULL,
  `total_amount` decimal(15,2) DEFAULT '0.00',
  `tax_type` enum('VAT','TOT','NONE') DEFAULT 'NONE',
  `tax_amount` decimal(15,2) DEFAULT '0.00',
  `grand_total` decimal(15,2) DEFAULT '0.00',
  `notes` text,
  `received_by` int NOT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `received_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`stock_receipt_id`),
  UNIQUE KEY `receipt_number` (`receipt_number`)
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_receipts`
--

LOCK TABLES `stock_receipts` WRITE;
/*!40000 ALTER TABLE `stock_receipts` DISABLE KEYS */;
INSERT INTO `stock_receipts` VALUES (1,'RC-20260403-0001',1,NULL,1,'pending_inspection',NULL,NULL,0.00,'NONE',0.00,0.00,'Order placed with supplier\ncbcjbas',1,'2026-04-03 10:07:27','2026-04-03 10:07:27','2026-04-03 07:07:27'),(2,'RC-20260403-0002',1,NULL,1,'pending_inspection',NULL,NULL,0.00,'NONE',0.00,0.00,'Order placed with supplier\ncbcjbas',1,'2026-04-03 10:07:51','2026-04-03 10:07:51','2026-04-03 07:07:51'),(3,'RC-20260403-0003',1,NULL,1,'pending_inspection',NULL,NULL,0.00,'NONE',0.00,0.00,'Order placed with supplier\ncbcjbas',1,'2026-04-03 10:09:23','2026-04-03 10:09:23','2026-04-03 07:09:23'),(4,'RC-20260403-0004',1,NULL,1,'pending_inspection',NULL,NULL,0.00,'NONE',0.00,0.00,'Order placed with supplier\ncbcjbas',1,'2026-04-03 10:12:51','2026-04-03 10:12:51','2026-04-03 07:12:51'),(5,'RC-20260403-0005',1,NULL,1,'pending_inspection',NULL,NULL,0.00,'NONE',0.00,0.00,'Order placed with supplier\ncbcjbas',1,'2026-04-03 10:13:18','2026-04-03 10:13:18','2026-04-03 07:13:18'),(6,'RC-20260403-0006',7,NULL,1,'pending_inspection',NULL,NULL,0.00,'NONE',0.00,0.00,'\nProcurement step by Purchase Order PR-20260403-0002 - sami\nProcurement step by Purchase Order PR-20260403-0002 - sami\nf\nProcurement step by Purchase Order PR-20260403-0002 - sami\nvjkv\nvjkv',1,'2026-04-03 10:13:20','2026-04-03 10:13:20','2026-04-03 07:13:20'),(7,'RC-20260403-0007',5,NULL,1,'pending_inspection',NULL,NULL,0.00,'NONE',0.00,0.00,'\nProcurement step by Purchase Order PR-20260402-0002 - sami\nProcurement step by Purchase Order PR-20260402-0002 - sami\nProcurement step by Purchase Order PR-20260402-0002 - sami\nsupplkier',1,'2026-04-03 10:13:32','2026-04-03 10:13:32','2026-04-03 07:13:32'),(8,'RC-20260403-0008',1,NULL,1,'pending_inspection',NULL,NULL,0.00,'NONE',0.00,0.00,'Order placed with supplier\ncbcjbas',1,'2026-04-03 10:17:54','2026-04-03 10:17:54','2026-04-03 07:17:54'),(9,'RC-20260403-0009',1,NULL,1,'pending_inspection',NULL,NULL,0.00,'NONE',0.00,0.00,'Order placed with supplier\ncbcjbas',1,'2026-04-03 10:18:03','2026-04-03 10:18:03','2026-04-03 07:18:03'),(10,'RC-20260403-0010',8,NULL,1,'pending_inspection',NULL,NULL,0.00,'NONE',0.00,0.00,'\nProcurement step by Purchase Order PR-20260403-0003 - sami\nProcurement step by Purchase Order PR-20260403-0003 - sami\nsvsv\nProcurement step by Purchase Order PR-20260403-0003 - sami\nwfwf\nwfwf',1,'2026-04-03 10:18:06','2026-04-03 10:18:06','2026-04-03 07:18:06'),(11,'RC-20260403-0011',1,NULL,1,'pending_inspection',NULL,NULL,0.00,'NONE',0.00,0.00,'Order placed with supplier\ncbcjbas',1,'2026-04-03 10:21:19','2026-04-03 10:21:19','2026-04-03 07:21:19'),(12,'RC-20260403-0012',8,NULL,1,'pending_inspection',NULL,NULL,0.00,'NONE',0.00,0.00,'\nProcurement step by Purchase Order PR-20260403-0003 - sami\nProcurement step by Purchase Order PR-20260403-0003 - sami\nsvsv\nProcurement step by Purchase Order PR-20260403-0003 - sami\nwfwf\nwfwf',1,'2026-04-03 10:21:24','2026-04-03 10:21:24','2026-04-03 07:21:24'),(13,'RC-20260403-0013',8,NULL,1,'pending_inspection',NULL,NULL,0.00,'NONE',0.00,0.00,'\nProcurement step by Purchase Order PR-20260403-0003 - sami\nProcurement step by Purchase Order PR-20260403-0003 - sami\nsvsv\nProcurement step by Purchase Order PR-20260403-0003 - sami\nwfwf\nwfwf',1,'2026-04-03 10:23:37','2026-04-03 10:23:37','2026-04-03 07:23:37'),(14,'RC-20260403-0014',8,NULL,1,'inspected','2026-04-03 07:27:57',NULL,0.00,'NONE',0.00,0.00,'pending_inspection',1,'2026-04-03 10:24:45','2026-04-03 10:27:57','2026-04-03 07:24:45'),(15,'RC-20260407-0001',13,NULL,1,'inspected','2026-04-07 07:34:00',NULL,0.00,'NONE',0.00,0.00,'pending_inspection',1,'2026-04-07 10:32:28','2026-04-07 10:34:00','2026-04-07 07:32:28'),(16,'RC-20260411-0001',15,NULL,1,'inspected','2026-04-11 15:03:48',NULL,0.00,'NONE',0.00,0.00,'pending_inspection',1,'2026-04-11 18:03:33','2026-04-11 18:03:48','2026-04-11 15:03:33'),(17,'RC-20260412-0001',14,NULL,1,'inspected','2026-04-12 15:31:19',NULL,0.00,'NONE',0.00,0.00,'pending_inspection',1,'2026-04-12 18:31:11','2026-04-12 18:31:19','2026-04-12 15:31:11'),(18,'RC-20260412-0002',16,NULL,1,'inspected','2026-04-12 17:16:33',NULL,0.00,'NONE',0.00,0.00,'pending_inspection',1,'2026-04-12 20:16:25','2026-04-12 20:16:33','2026-04-12 17:16:25');
/*!40000 ALTER TABLE `stock_receipts` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-04-16 18:50:40
