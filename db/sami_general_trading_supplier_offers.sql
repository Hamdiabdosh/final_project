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
-- Table structure for table `supplier_offers`
--

DROP TABLE IF EXISTS `supplier_offers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `supplier_offers` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `purchase_request_id` int unsigned NOT NULL,
  `supplier_id` int unsigned NOT NULL,
  `offered_price` decimal(12,2) NOT NULL,
  `delivery_days` int NOT NULL,
  `payment_terms` varchar(255) DEFAULT NULL,
  `notes` text,
  `status` varchar(50) DEFAULT 'pending',
  `accepted_by` int unsigned DEFAULT NULL,
  `accepted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `tiered_pricing` json DEFAULT NULL,
  `fixed_total_price` decimal(12,2) DEFAULT NULL,
  `discount_rules` text,
  `delivery_conditions` text,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `supplier_offers`
--

LOCK TABLES `supplier_offers` WRITE;
/*!40000 ALTER TABLE `supplier_offers` DISABLE KEYS */;
INSERT INTO `supplier_offers` VALUES (1,21,2,700.00,3,'30% advance','done\n[QTY APPROVAL REQUEST]\nRequested Qty: 1\nUnit Price at Qty: 50\nReason: if we buy more less price','quantity_pending',NULL,NULL,'2026-04-16 13:40:19','2026-04-16 14:51:35',NULL,NULL,NULL,NULL),(2,21,1,17.00,3,'30% advance','check this ','pending',NULL,NULL,'2026-04-16 14:55:07','2026-04-16 14:55:07',NULL,NULL,NULL,NULL),(3,21,1,70.00,3,'30% advance','hrere is my price','pending',NULL,NULL,'2026-04-16 15:28:58','2026-04-16 15:28:58',NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `supplier_offers` ENABLE KEYS */;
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
