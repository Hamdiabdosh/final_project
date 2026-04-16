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
-- Table structure for table `categories`
--

DROP TABLE IF EXISTS `categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `categories` (
  `category_id` int unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `parent_id` int DEFAULT NULL,
  `description` varchar(255) DEFAULT NULL,
  `sort_order` int DEFAULT '0',
  `is_active` tinyint(1) DEFAULT '1',
  `created_by` int unsigned DEFAULT NULL,
  `created_at` datetime DEFAULT NULL,
  `updated_at` datetime DEFAULT NULL,
  PRIMARY KEY (`category_id`),
  UNIQUE KEY `categories_name_unique` (`name`),
  KEY `idx_parent_id` (`parent_id`),
  KEY `idx_sort_order` (`sort_order`)
) ENGINE=InnoDB AUTO_INCREMENT=49 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `categories`
--

LOCK TABLES `categories` WRITE;
/*!40000 ALTER TABLE `categories` DISABLE KEYS */;
INSERT INTO `categories` VALUES (1,'metals',NULL,NULL,0,1,NULL,'2026-03-03 16:00:54','2026-03-03 16:00:54'),(29,'Construction Materials',NULL,'Building and construction materials',1,1,NULL,NULL,NULL),(30,'Electrical',NULL,'Electrical supplies',2,1,NULL,NULL,NULL),(31,'Plumbing',NULL,'Plumbing supplies',3,1,NULL,NULL,NULL),(32,'Tools',NULL,'Hand and power tools',4,1,NULL,NULL,NULL),(33,'Safety Equipment',NULL,'Personal protective equipment',5,1,NULL,NULL,NULL),(34,'Wiring',30,'Electrical wires and cables',1,1,NULL,NULL,NULL),(35,'Switches',30,'Light switches and sockets',2,1,NULL,NULL,NULL),(36,'Circuit Breakers',30,'MCB and fuse boxes',3,1,NULL,NULL,NULL),(37,'LED Lights',30,'LED bulbs and tubes',4,1,NULL,NULL,NULL),(38,'PVC Pipes',31,'PVC water pipes',1,1,NULL,NULL,NULL),(39,'Fittings',31,'Pipe fittings',2,1,NULL,NULL,NULL),(40,'Valves',31,'Water valves',3,1,NULL,NULL,NULL),(41,'Water Tanks',31,'Storage tanks',4,1,NULL,NULL,NULL),(42,'Hand Tools',32,'Hammers, screwdrivers',1,1,NULL,NULL,NULL),(43,'Power Tools',32,'Drills, saws',2,1,NULL,NULL,NULL),(44,'Measuring Tools',32,'Tape measures',3,1,NULL,NULL,NULL),(45,'Helmets',33,'Safety helmets',1,1,NULL,NULL,NULL),(46,'Gloves',33,'Work gloves',2,1,NULL,NULL,NULL),(47,'Safety Boots',33,'Safety shoes',3,1,NULL,NULL,NULL),(48,'Vests',33,'Hi-vis vests',4,1,NULL,NULL,NULL);
/*!40000 ALTER TABLE `categories` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-04-16 18:50:44
