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
-- Table structure for table `purchase_request_communications`
--

DROP TABLE IF EXISTS `purchase_request_communications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchase_request_communications` (
  `communication_id` int unsigned NOT NULL AUTO_INCREMENT,
  `purchase_request_id` int unsigned NOT NULL,
  `channel` varchar(30) NOT NULL,
  `subject` varchar(255) DEFAULT NULL,
  `message` text NOT NULL,
  `supplier_contact` varchar(255) DEFAULT NULL,
  `sent_by` int unsigned DEFAULT NULL,
  `sent_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `status` varchar(30) NOT NULL DEFAULT 'sent',
  `supplier_reply` text,
  `reply_at` timestamp NULL DEFAULT NULL,
  `metadata` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`communication_id`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchase_request_communications`
--

LOCK TABLES `purchase_request_communications` WRITE;
/*!40000 ALTER TABLE `purchase_request_communications` DISABLE KEYS */;
INSERT INTO `purchase_request_communications` VALUES (1,14,'email','Purchase Order PR-20260411-0001 - sami','Hello sami,\n\nPlease quote and confirm the following items:\n1. steel rod | Attr: blue / 16 | SKU: steel-rod-16-blue | Qty: 1 | Unit: $0.00\n\nDelivery branch: sabiyan\nReference: PR-20260411-0001\n\nRegards,\nProcurement Team','natay123@gmail.com',1,'2026-04-11 10:52:09','sent',NULL,NULL,'{\"source\":\"procurement_orders_ui\",\"request_number\":\"PR-20260411-0001\"}','2026-04-11 10:52:09','2026-04-11 10:52:09'),(2,15,'email','Purchase Order PR-20260411-0002 - sami','Hello sami,\n\nPlease quote and confirm the following items:\n1. steel rod | Attr: Simple | SKU: - | Qty: 1 | Unit: $0.00\n\nDelivery branch: sabiyan\nReference: PR-20260411-0002\n\nRegards,\nProcurement Team','natay123@gmail.com',1,'2026-04-11 14:55:26','responded','ok we have it and it will be delivered tomorrow','2026-04-11 14:58:01','{\"source\":\"procurement_orders_ui\",\"request_number\":\"PR-20260411-0002\"}','2026-04-11 14:55:26','2026-04-11 14:58:01'),(3,21,'email','Purchase Order PR-20260414-0004 - sami','Dear Supplier,\n\nWe are requesting quotation for the following items:\n\n1. new - Qty: 1\n\nTARGET TERMS (What we are looking for):\n- Target Price: Open per item\n- Maximum Budget: ETB 7,000\n- Required Delivery: 3 days\n- Delivery Location: sabiyan\n- Payment Terms: 30% advance\n\nPlease provide your best offer including price, delivery time, and payment terms.\n\nBest regards,\nProcurement Team','natay123@gmail.com',1,'2026-04-15 14:53:04','sent',NULL,NULL,'{\"source\":\"procurement_orders_ui\",\"request_number\":\"PR-20260414-0004\"}','2026-04-15 14:53:04','2026-04-15 14:53:04'),(4,21,'sms','Purchase Order PR-20260414-0004 - sami','Dear Supplier,\n\nWe are requesting quotation for the following items:\n\n1. new - Qty: 1\n\nTARGET TERMS (What we are looking for):\n- Target Price: Open per item\n- Maximum Budget: ETB 7,000\n- Required Delivery: 3 days\n- Delivery Location: sabiyan\n- Payment Terms: 30% advance\n\nPlease provide your best offer including price, delivery time, and payment terms.\n\nBest regards,\nProcurement Team','+251973195789',1,'2026-04-15 14:53:29','sent',NULL,NULL,'{\"source\":\"procurement_orders_ui\",\"request_number\":\"PR-20260414-0004\"}','2026-04-15 14:53:29','2026-04-15 14:53:29'),(5,21,'email','Purchase Order PR-20260414-0004 - sami','Dear Supplier,\n\nWe are requesting quotation for the following items:\n\n1. new - Qty: 1\n\nTARGET TERMS (What we are looking for):\n- Target Price: ETB 7,000 per item\n- Maximum Budget: ETB 7,000\n- Required Delivery: 7 days\n- Delivery Location: sabiyan\n- Payment Terms: 30% advance\n\nPlease provide your best offer including price, delivery time, and payment terms.\n\nBest regards,\nProcurement Team','natay123@gmail.com',1,'2026-04-15 15:05:34','sent',NULL,NULL,'{\"source\":\"procurement_orders_ui\",\"request_number\":\"PR-20260414-0004\"}','2026-04-15 15:05:34','2026-04-15 15:05:34'),(6,21,'email','Purchase Order PR-20260414-0004 - hamdi','Dear Supplier,\n\nWe are requesting quotation for the following items:\n\n1. new - Qty: 1\n\nTARGET TERMS (What we are looking for):\n- Target Price: ETB 7,000 per item\n- Maximum Budget: ETB 7,000\n- Required Delivery: 7 days\n- Delivery Location: sabiyan\n- Payment Terms: 30% advance\n\nPlease provide your best offer including price, delivery time, and payment terms.\n\nBest regards,\nProcurement Team','naye734@gmail.com',1,'2026-04-15 15:07:28','sent',NULL,NULL,'{\"source\":\"procurement_orders_ui\",\"request_number\":\"PR-20260414-0004\"}','2026-04-15 15:07:28','2026-04-15 15:07:28'),(7,21,'email','Purchase Order PR-20260414-0004 - sami','Dear Supplier,\n\nWe would like to request a quotation for the following item:\n\n- Product: 1. new - Qty: 1\n- Delivery Location: sabiyan\n\nPlease provide your best offer including:\n\n- Unit price\n- Delivery time\n- Payment terms\n- Any available discounts (especially for larger quantities)\n- Any additional conditions or notes\n\nIf possible, you may also include price variations for different quantities.\n\nWe look forward to your response.\n\nBest regards,  \nProcurement Team','natay123@gmail.com',1,'2026-04-16 13:40:27','responded','ok i agree with this price','2026-04-16 13:48:14','{\"source\":\"procurement_orders_ui\",\"request_number\":\"PR-20260414-0004\"}','2026-04-16 13:40:27','2026-04-16 13:48:14');
/*!40000 ALTER TABLE `purchase_request_communications` ENABLE KEYS */;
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
