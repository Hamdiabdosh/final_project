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
-- Table structure for table `purchase_request_items`
--

DROP TABLE IF EXISTS `purchase_request_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchase_request_items` (
  `purchase_request_item_id` int NOT NULL AUTO_INCREMENT,
  `purchase_request_id` int NOT NULL,
  `product_id` int DEFAULT NULL,
  `product_name` varchar(255) NOT NULL,
  `requested_quantity` int unsigned NOT NULL,
  `unit_cost` decimal(15,2) DEFAULT NULL,
  `total_cost` decimal(15,2) DEFAULT '0.00',
  `notes` text,
  `product_image` text,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `variant_id` int unsigned DEFAULT NULL,
  PRIMARY KEY (`purchase_request_item_id`),
  KEY `idx_purchase_request_items_variant_id` (`variant_id`),
  CONSTRAINT `purchase_request_items_variant_id_foreign` FOREIGN KEY (`variant_id`) REFERENCES `product_variants` (`variant_id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=20 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchase_request_items`
--

LOCK TABLES `purchase_request_items` WRITE;
/*!40000 ALTER TABLE `purchase_request_items` DISABLE KEYS */;
INSERT INTO `purchase_request_items` VALUES (1,3,16,'steel rod',1,NULL,0.00,NULL,NULL,'2026-04-01 19:13:24',20),(2,4,16,'steel rod',1,NULL,0.00,NULL,NULL,'2026-04-02 09:09:21',NULL),(3,5,16,'steel rod',1,NULL,0.00,NULL,NULL,'2026-04-02 11:29:53',20),(4,6,16,'steel rod',1,NULL,0.00,NULL,NULL,'2026-04-03 08:32:48',NULL),(5,7,16,'steel rod',1,NULL,0.00,NULL,NULL,'2026-04-03 08:47:53',20),(6,8,16,'steel rod',1,NULL,0.00,NULL,NULL,'2026-04-03 09:01:10',NULL),(7,9,16,'steel rod',1,NULL,0.00,NULL,NULL,'2026-04-03 09:47:33',20),(8,10,16,'steel rod',1,NULL,0.00,NULL,NULL,'2026-04-03 10:00:24',20),(9,11,16,'steel rod',1,NULL,0.00,NULL,NULL,'2026-04-03 11:26:56',20),(10,12,16,'steel rod',1,NULL,0.00,NULL,NULL,'2026-04-03 11:44:31',NULL),(11,13,16,'steel rod',1,NULL,0.00,NULL,NULL,'2026-04-07 10:18:35',NULL),(12,14,16,'steel rod',1,NULL,0.00,NULL,NULL,'2026-04-11 13:51:19',20),(13,15,16,'steel rod',1,NULL,0.00,NULL,NULL,'2026-04-11 14:56:48',NULL),(14,16,16,'steel rod',1,7000.00,7000.00,NULL,NULL,'2026-04-12 18:33:25',20),(15,17,17,'new',1,700.00,700.00,NULL,NULL,'2026-04-12 20:18:42',NULL),(16,18,16,'steel rod',1,NULL,0.00,NULL,NULL,'2026-04-14 11:54:10',NULL),(17,19,16,'steel rod',2,7000.00,14000.00,NULL,NULL,'2026-04-14 12:57:42',20),(18,20,16,'steel rod',1,7000.00,7000.00,NULL,NULL,'2026-04-14 13:10:21',20),(19,21,17,'new',1,700.00,700.00,NULL,NULL,'2026-04-14 13:18:26',NULL);
/*!40000 ALTER TABLE `purchase_request_items` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-04-16 18:50:43
