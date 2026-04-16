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
-- Table structure for table `payment_evidence`
--

DROP TABLE IF EXISTS `payment_evidence`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_evidence` (
  `payment_evidence_id` int unsigned NOT NULL AUTO_INCREMENT,
  `purchase_request_id` int unsigned NOT NULL,
  `payment_type` enum('advance','final') NOT NULL,
  `evidence_url` varchar(500) NOT NULL,
  `description` varchar(500) DEFAULT NULL,
  `uploaded_by` int unsigned DEFAULT NULL,
  `uploaded_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`payment_evidence_id`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment_evidence`
--

LOCK TABLES `payment_evidence` WRITE;
/*!40000 ALTER TABLE `payment_evidence` DISABLE KEYS */;
INSERT INTO `payment_evidence` VALUES (1,5,'advance','/uploads/no sign of weakness-1775193736671-578588837.jpg','Advance payment screenshot',1,'2026-04-03 05:22:16'),(2,5,'advance','/uploads/GIZE CARS-1775194180851-691039221.jpg','Advance payment screenshot',1,'2026-04-03 05:29:41'),(3,5,'advance','/uploads/GIZE CARS-1775194533496-313437266.jpg','Advance payment screenshot',1,'2026-04-03 05:35:33'),(4,5,'advance','/uploads/GIZE CARS-1775194783084-181433678.jpg','Advance payment screenshot',1,'2026-04-03 05:39:43'),(5,7,'advance','/uploads/GIZE CARS-1775195484148-744429471.jpg','Advance payment screenshot',1,'2026-04-03 05:51:24'),(6,8,'advance','/uploads/GIZE CARS-1775202623335-671790632.jpg','Advance payment screenshot',1,'2026-04-03 07:50:23'),(7,9,'advance','/uploads/GIZE CARS-1775203108991-908005524.jpg','Advance payment screenshot',1,'2026-04-03 07:58:29'),(8,10,'advance','/uploads/photo_2025-11-21_12-53-37-1775203148703-88399770.jpg','Advance payment screenshot',1,'2026-04-03 07:59:08'),(9,10,'advance','/uploads/GIZE CARS-1775203754840-99587580.jpg','Advance payment screenshot',1,'2026-04-03 08:09:14'),(10,13,'advance','/uploads/GIZE CARS-1775547078418-301088397.jpg','Advance payment screenshot',1,'2026-04-07 07:31:18'),(11,11,'advance','/uploads/dashboard design-1775893927379-261989617.jpg','Advance payment screenshot',1,'2026-04-11 07:52:07'),(12,15,'advance','/uploads/no sign of weakness-1775919675308-155998992.jpg','Advance payment screenshot',1,'2026-04-11 15:01:15');
/*!40000 ALTER TABLE `payment_evidence` ENABLE KEYS */;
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
