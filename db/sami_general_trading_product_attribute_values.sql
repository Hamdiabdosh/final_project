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
-- Table structure for table `product_attribute_values`
--

DROP TABLE IF EXISTS `product_attribute_values`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_attribute_values` (
  `value_id` int unsigned NOT NULL AUTO_INCREMENT,
  `attribute_id` int unsigned DEFAULT NULL,
  `value` varchar(255) DEFAULT NULL,
  `display_value` varchar(255) DEFAULT NULL,
  `color_code` varchar(7) DEFAULT NULL,
  `sort_order` int DEFAULT '0',
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`value_id`),
  KEY `product_attribute_values_attribute_id_foreign` (`attribute_id`),
  CONSTRAINT `product_attribute_values_attribute_id_foreign` FOREIGN KEY (`attribute_id`) REFERENCES `product_attributes` (`attribute_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_attribute_values`
--

LOCK TABLES `product_attribute_values` WRITE;
/*!40000 ALTER TABLE `product_attribute_values` DISABLE KEYS */;
INSERT INTO `product_attribute_values` VALUES (1,9,'10','10',NULL,0,1,'2026-03-03 15:59:25','2026-03-03 15:59:25'),(2,9,'8','8',NULL,1,1,'2026-03-03 16:00:16','2026-03-03 16:00:16'),(3,9,'16','16',NULL,2,1,'2026-03-03 16:00:16','2026-03-03 16:00:16'),(4,9,'14','14',NULL,3,1,'2026-03-03 16:00:16','2026-03-03 16:00:16'),(5,9,'20','20',NULL,4,1,'2026-03-03 16:00:16','2026-03-03 16:00:16'),(6,3,'red','red',NULL,1,1,'2026-03-09 05:48:07','2026-03-09 05:48:07'),(7,3,'blue','blue',NULL,2,1,'2026-03-09 05:48:07','2026-03-09 05:48:07'),(8,3,'red','red',NULL,3,1,'2026-03-09 05:48:07','2026-03-09 05:48:07'),(9,2,'12','12',NULL,1,1,'2026-03-26 11:23:00','2026-03-26 11:23:00'),(10,2,'16','16',NULL,2,1,'2026-03-26 11:23:00','2026-03-26 11:23:00'),(11,2,'20','20',NULL,3,1,'2026-03-26 11:23:00','2026-03-26 11:23:00'),(12,2,'24','24',NULL,4,1,'2026-03-26 11:23:00','2026-03-26 11:23:00'),(13,2,'26','26',NULL,5,1,'2026-03-26 11:23:00','2026-03-26 11:23:00'),(14,2,'27.5','27.5',NULL,6,1,'2026-03-26 11:23:00','2026-03-26 11:23:00'),(15,2,'29','29',NULL,7,1,'2026-03-26 11:23:00','2026-03-26 11:23:00');
/*!40000 ALTER TABLE `product_attribute_values` ENABLE KEYS */;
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
