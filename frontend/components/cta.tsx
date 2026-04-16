"use client"

import { motion } from "framer-motion"
import Link from "@/src/lib/next-link"
import { ArrowRight } from "lucide-react"

export default function CTA() {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 bg-background">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        viewport={{ once: true }}
        className="max-w-4xl mx-auto text-center"
      >
        <h2 className="text-4xl md:text-5xl font-bold mb-6">Ready to Transform Your Business?</h2>
        <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
          Join hundreds of business owners who are already using BizHub to streamline their operations and boost
          profitability.
        </p>
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Link href="/auth/register" className="btn-primary inline-flex items-center gap-2">
            Start Free Trial
            <ArrowRight size={20} />
          </Link>
        </motion.div>
        <p className="text-sm text-muted-foreground mt-4">No credit card required. 14-day free trial.</p>
      </motion.div>
    </section>
  )
}
