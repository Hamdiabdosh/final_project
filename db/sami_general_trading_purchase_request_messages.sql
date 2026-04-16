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
-- Table structure for table `purchase_request_messages`
--

DROP TABLE IF EXISTS `purchase_request_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchase_request_messages` (
  `message_id` int unsigned NOT NULL AUTO_INCREMENT,
  `purchase_request_id` int NOT NULL,
  `user_id` int NOT NULL,
  `message` text NOT NULL,
  `attachment_url` varchar(500) DEFAULT NULL,
  `is_system_message` tinyint(1) DEFAULT '0',
  `parent_message_id` int DEFAULT NULL,
  `message_type` varchar(50) DEFAULT 'comment',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `stage` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`message_id`),
  KEY `idx_pr_messages_pr_id` (`purchase_request_id`),
  KEY `idx_pr_messages_user_id` (`user_id`),
  KEY `idx_pr_messages_created_at` (`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchase_request_messages`
--

LOCK TABLES `purchase_request_messages` WRITE;
/*!40000 ALTER TABLE `purchase_request_messages` DISABLE KEYS */;
INSERT INTO `purchase_request_messages` VALUES (1,21,1,'Supplier offer recorded: hamdi, Price 700 ETB, Delivery 3 days',NULL,1,NULL,'system','2026-04-16 13:40:19','2026-04-16 13:40:19','negotiating'),(2,21,1,'RFQ document created: RFQ-1776346862062-1',NULL,1,NULL,'system','2026-04-16 13:41:02','2026-04-16 13:41:02','negotiating'),(3,21,5,'show the price tiers',NULL,0,NULL,'comment','2026-04-16 13:58:16','2026-04-16 13:58:16','negotiating'),(4,21,1,'? Quantity increase requested: 1 units at 50 ETB/unit from hamdi. Reason: if we buy more less price. Awaiting Manager approval.',NULL,1,NULL,'system','2026-04-16 14:51:35','2026-04-16 14:51:35','negotiating'),(5,21,1,'Supplier offer recorded: sami, Price 17 ETB, Delivery 3 days',NULL,1,NULL,'system','2026-04-16 14:55:07','2026-04-16 14:55:07','negotiating'),(6,21,1,'Supplier offer recorded: sami, Price 70 ETB, Delivery 3 days',NULL,1,NULL,'system','2026-04-16 15:28:58','2026-04-16 15:28:58','negotiating');
/*!40000 ALTER TABLE `purchase_request_messages` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-04-16 18:50:41
