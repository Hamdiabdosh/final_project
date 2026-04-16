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
-- Table structure for table `product_variants`
--

DROP TABLE IF EXISTS `product_variants`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_variants` (
  `variant_id` int unsigned NOT NULL AUTO_INCREMENT,
  `product_id` int unsigned DEFAULT NULL,
  `sku` varchar(100) DEFAULT NULL,
  `barcode` varchar(100) DEFAULT NULL,
  `cost_price` decimal(12,2) DEFAULT NULL,
  `retail_price` decimal(12,2) DEFAULT NULL,
  `wholesale_price` decimal(12,2) DEFAULT NULL,
  `image` text,
  `description` text,
  `variant_signature` varchar(255) DEFAULT NULL,
  `expiry_date` date DEFAULT NULL,
  `stock_quantity` int DEFAULT '0',
  `low_threshold` int DEFAULT '10',
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `branch_id` int unsigned DEFAULT NULL,
  `retail_max_quantity` int DEFAULT '0',
  `wholesale_max_quantity` int DEFAULT '0',
  PRIMARY KEY (`variant_id`),
  UNIQUE KEY `idx_variants_sku` (`sku`),
  UNIQUE KEY `uq_product_variant_signature` (`product_id`,`variant_signature`),
  KEY `idx_variants_product` (`product_id`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_variants`
--

LOCK TABLES `product_variants` WRITE;
/*!40000 ALTER TABLE `product_variants` DISABLE KEYS */;
INSERT INTO `product_variants` VALUES (1,2,'metalsrode-1772879549511',NULL,7777.00,99.00,NULL,NULL,NULL,NULL,NULL,999,99,1,'2026-03-07 10:32:29','2026-03-07 10:32:29',1,888,0),(2,3,'metalrodd-1772880082205',NULL,888888.00,999.00,NULL,NULL,NULL,NULL,NULL,89787,99,1,'2026-03-07 10:41:22','2026-03-07 10:41:22',1,777,0),(3,4,'nafs-1772902212161',NULL,77777.00,45.00,NULL,NULL,NULL,NULL,NULL,777,99,1,'2026-03-07 16:50:12','2026-03-07 16:50:12',1,98,0),(4,5,'metal rodss-1772991195912',NULL,55.00,777.00,NULL,NULL,NULL,NULL,NULL,5556,77,1,'2026-03-08 17:33:16','2026-03-08 17:33:16',1,5556,0),(6,6,'metal rodss22-1772991271975',NULL,45.00,6675675.00,NULL,NULL,NULL,NULL,NULL,666,7,1,'2026-03-08 17:34:32','2026-03-08 17:34:32',1,46,0),(8,7,'merod123-1772991334351',NULL,555.00,464.00,NULL,NULL,NULL,NULL,NULL,6767,5,1,'2026-03-08 17:35:34','2026-03-08 17:35:34',NULL,546,0),(10,8,'rodes-1772991355598',NULL,555.00,464.00,NULL,NULL,NULL,NULL,NULL,6767,5,1,'2026-03-08 17:35:55','2026-03-08 17:35:55',NULL,546,0),(12,9,'metalrodd-1772995832797',NULL,555.00,55.00,NULL,NULL,NULL,NULL,NULL,44,55,1,'2026-03-08 18:50:32','2026-03-08 18:50:32',1,55555,0),(18,15,'lights-1773040704199','hd98newy84ro',988.00,8998.00,NULL,'/uploads/logo-1773040704245-189749511.png','dkjfscugiselkvj',NULL,NULL,7877,999,1,'2026-03-09 07:18:24','2026-03-09 07:18:24',1,8988,0),(19,15,'lights-1773040704199-2','345wefwt2g',345345.00,345345.00,NULL,'/uploads/no sign of weakness-1773040704253-519645016.jpg','evbgb',NULL,NULL,45325,345,1,'2026-03-09 07:18:24','2026-03-09 07:18:24',1,3453534,0),(20,16,'steel-rod-16-blue',NULL,7000.00,400.00,5000.00,'/uploads/color combo-1775059949096-182438350.jpg','sdbfskdvsb','3:7:|9:3:',NULL,0,5,1,'2026-04-01 16:12:29','2026-04-01 16:12:29',NULL,999,88);
/*!40000 ALTER TABLE `product_variants` ENABLE KEYS */;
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
