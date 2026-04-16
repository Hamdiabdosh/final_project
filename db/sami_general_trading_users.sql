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
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `users_id` int NOT NULL,
  `username` varchar(100) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('admin','manager','cashier','inventory_staff','accountant','procurement') NOT NULL DEFAULT 'cashier',
  `status` enum('active','inactive') DEFAULT 'active',
  `branch_id` int DEFAULT NULL,
  `created_by` int DEFAULT NULL,
  `updated_by` int DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `full_name` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`users_id`),
  UNIQUE KEY `username` (`username`),
  UNIQUE KEY `email` (`email`),
  KEY `idx_users_branch` (`branch_id`),
  KEY `idx_users_role` (`role`),
  CONSTRAINT `users_ibfk_1` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`branch_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'natay','natay@bizhub.com','$2b$10$P.CM8HmGVWXDu.6JhNaBTO53JlGjmLg2Mxm0ZUFgMlI0D2STMnA0y','admin','active',1,14,14,'2026-02-24 15:53:23','2026-03-08 15:26:53',NULL),(2,'HAMDI','hamdi@gmail.com','$2b$10$owRCbZty9B3wd1bVZwNX5OGkCQk/EvcvfSkmmb2NEHLgvoLK2TlIS','inventory_staff','active',1,1,1,'2026-02-24 16:18:35','2026-02-24 16:18:35',NULL),(3,'ABEBE ','abebe@gmail.com','$2b$10$x8JXBRCfH08wCK4IJzkXR.L7amzMfHd0nvPtZbCm5C7o1TSese3qm','manager','active',1,1,1,'2026-04-07 10:37:51','2026-04-07 10:37:51',NULL),(4,'kidist','kidist@gmail.com','$2b$10$feauDPsDoXu2f9GgqidPg.RHsm1mQxR2i/utREheRlNA48indpMly','cashier','active',1,1,1,'2026-04-07 10:39:17','2026-04-07 10:39:17',NULL),(5,'accountant','acc@gmail.com','$2b$10$aY.FZKeEE10bIEt3KhlUg.8qFfNsKy6nVuL8xeytlOyH5gNieSH0.','accountant','active',1,1,1,'2026-04-07 10:41:33','2026-04-14 12:00:13',NULL),(6,'procurment','pro@gmail.com','$2b$10$iRDjIrPWrb2U1wG6dsqGBejQPKepHvB1w8x6WWsRqGfAXuMHB.cUW','procurement','active',1,1,1,'2026-04-07 10:42:23','2026-04-07 10:42:23',NULL);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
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
