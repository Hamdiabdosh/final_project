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
-- Table structure for table `dashboard_widget_settings`
--

DROP TABLE IF EXISTS `dashboard_widget_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `dashboard_widget_settings` (
  `setting_id` int unsigned NOT NULL AUTO_INCREMENT,
  `role` varchar(50) NOT NULL,
  `widget_key` varchar(50) NOT NULL,
  `enabled` tinyint(1) DEFAULT '1',
  `position` int DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_id`),
  UNIQUE KEY `dashboard_widget_settings_role_widget_key_unique` (`role`,`widget_key`)
) ENGINE=InnoDB AUTO_INCREMENT=49 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `dashboard_widget_settings`
--

LOCK TABLES `dashboard_widget_settings` WRITE;
/*!40000 ALTER TABLE `dashboard_widget_settings` DISABLE KEYS */;
INSERT INTO `dashboard_widget_settings` VALUES (1,'admin','recentSales',1,1,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(2,'admin','topProducts',1,2,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(3,'admin','lowStock',1,3,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(4,'admin','activityFeed',1,4,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(5,'admin','revenueChart',1,5,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(6,'admin','inventorySummary',1,6,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(7,'admin','purchaseRequests',1,7,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(8,'admin','quickActions',1,8,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(9,'manager','recentSales',1,1,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(10,'manager','topProducts',1,2,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(11,'manager','lowStock',1,3,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(12,'manager','activityFeed',1,4,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(13,'manager','revenueChart',1,5,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(14,'manager','inventorySummary',1,6,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(15,'manager','purchaseRequests',1,7,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(16,'manager','quickActions',1,8,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(17,'accountant','recentSales',1,1,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(18,'accountant','topProducts',0,2,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(19,'accountant','lowStock',1,3,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(20,'accountant','activityFeed',1,4,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(21,'accountant','revenueChart',1,5,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(22,'accountant','inventorySummary',0,6,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(23,'accountant','purchaseRequests',1,7,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(24,'accountant','quickActions',1,8,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(25,'procurement','recentSales',0,1,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(26,'procurement','topProducts',1,2,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(27,'procurement','lowStock',1,3,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(28,'procurement','activityFeed',1,4,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(29,'procurement','revenueChart',0,5,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(30,'procurement','inventorySummary',1,6,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(31,'procurement','purchaseRequests',1,7,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(32,'procurement','quickActions',1,8,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(33,'inventory_staff','recentSales',0,1,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(34,'inventory_staff','topProducts',0,2,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(35,'inventory_staff','lowStock',1,3,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(36,'inventory_staff','activityFeed',1,4,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(37,'inventory_staff','revenueChart',0,5,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(38,'inventory_staff','inventorySummary',1,6,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(39,'inventory_staff','purchaseRequests',1,7,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(40,'inventory_staff','quickActions',1,8,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(41,'cashier','recentSales',1,1,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(42,'cashier','topProducts',0,2,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(43,'cashier','lowStock',0,3,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(44,'cashier','activityFeed',1,4,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(45,'cashier','revenueChart',0,5,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(46,'cashier','inventorySummary',0,6,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(47,'cashier','purchaseRequests',0,7,'2026-04-16 09:30:38','2026-04-16 09:30:38'),(48,'cashier','quickActions',1,8,'2026-04-16 09:30:38','2026-04-16 09:30:38');
/*!40000 ALTER TABLE `dashboard_widget_settings` ENABLE KEYS */;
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
