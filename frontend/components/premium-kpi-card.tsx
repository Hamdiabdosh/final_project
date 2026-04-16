"use client"

import { motion } from "framer-motion"
import { useEffect, useRef, useState, type ComponentType } from "react"
import { TrendingUp, TrendingDown } from "lucide-react"

interface SparklineProps {
  data: number[]
  color: string
  height?: number
}

function Sparkline({ data, color, height = 40 }: SparklineProps) {
  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1
  
  const points = data.map((value, index) => {
    const x = (index / (data.length - 1)) * 100
    const y = height - ((value - min) / range) * (height - 4)
    return `${x},${y}`
  }).join(" ")

  return (
    <svg width="100%" height={height} className="overflow-visible" preserveAspectRatio="none">
      <defs>
        <linearGradient id={`spark-${color}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="1" />
        </linearGradient>
      </defs>
      <polyline
        fill="none"
        stroke={`url(#spark-${color})`}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
      <circle
        cx={((data.length - 1) / (data.length - 1)) * 100}
        cy={height - ((data[data.length - 1] - min) / range) * (height - 4)}
        r="3"
        fill={color}
      />
    </svg>
  )
}

interface AnimatedCounterProps {
  value: number
  prefix?: string
  suffix?: string
  duration?: number
}

function AnimatedCounter({ value, prefix = "", suffix = "", duration = 1500 }: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const [displayValue, setDisplayValue] = useState(0)
  const startTime = useRef<number | null>(null)
  const animationFrame = useRef<number | null>(null)
  
  useEffect(() => {
    const animate = (timestamp: number) => {
      if (!startTime.current) startTime.current = timestamp
      const progress = Math.min((timestamp - startTime.current) / duration, 1)
      
      // Easing function (ease-out-cubic)
      const easeOut = 1 - Math.pow(1 - progress, 3)
      
      setDisplayValue(Math.round(value * easeOut))
      
      if (progress < 1) {
        animationFrame.current = requestAnimationFrame(animate)
      }
    }
    
    animationFrame.current = requestAnimationFrame(animate)
    
    return () => {
      if (animationFrame.current) {
        cancelAnimationFrame(animationFrame.current)
      }
    }
  }, [value, duration])
  
  return (
    <span ref={ref} className="tabular-nums">
      {prefix}{displayValue.toLocaleString()}{suffix}
    </span>
  )
}

interface PremiumKPICardProps {
  title: string
  value: number
  prefix?: string
  suffix?: string
  trend: number
  icon: ComponentType<{ className?: string }>
  sparklineData?: number[]
  colorScheme: "green" | "red" | "blue" | "purple" | "amber" | "emerald"
  className?: string
}

const colorSchemes = {
  green: {
    gradient: "from-emerald-500 to-emerald-600",
    bgGradient: "from-emerald-50 to-emerald-100 dark:from-emerald-900/20 dark:to-emerald-800/10",
    glow: "shadow-glow-green",
    sparkline: "#10b981",
    text: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-100 dark:bg-emerald-900/30",
  },
  emerald: {
    gradient: "from-emerald-500 to-teal-600",
    bgGradient: "from-emerald-50 to-teal-100 dark:from-emerald-900/20 dark:to-teal-800/10",
    glow: "shadow-glow-green",
    sparkline: "#10b981",
    text: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-100 dark:bg-emerald-900/30",
  },
  red: {
    gradient: "from-rose-500 to-rose-600",
    bgGradient: "from-rose-50 to-rose-100 dark:from-rose-900/20 dark:to-rose-800/10",
    glow: "shadow-glow-purple",
    sparkline: "#f43f5e",
    text: "text-rose-600 dark:text-rose-400",
    bg: "bg-rose-100 dark:bg-rose-900/30",
  },
  blue: {
    gradient: "from-blue-500 to-blue-600",
    bgGradient: "from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/10",
    glow: "shadow-glow-blue",
    sparkline: "#3b82f6",
    text: "text-blue-600 dark:text-blue-400",
    bg: "bg-blue-100 dark:bg-blue-900/30",
  },
  purple: {
    gradient: "from-violet-500 to-violet-600",
    bgGradient: "from-violet-50 to-violet-100 dark:from-violet-900/20 dark:to-violet-800/10",
    glow: "shadow-glow-purple",
    sparkline: "#8b5cf6",
    text: "text-violet-600 dark:text-violet-400",
    bg: "bg-violet-100 dark:bg-violet-900/30",
  },
  amber: {
    gradient: "from-amber-500 to-amber-600",
    bgGradient: "from-amber-50 to-amber-100 dark:from-amber-900/20 dark:to-amber-800/10",
    glow: "shadow-glow-amber",
    sparkline: "#f59e0b",
    text: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-100 dark:bg-amber-900/30",
  },
}

export default function PremiumKPICard({
  title,
  value,
  prefix = "",
  suffix = "",
  trend,
  icon: Icon,
  sparklineData,
  colorScheme,
  className = "",
}: PremiumKPICardProps) {
  const colors = colorSchemes[colorScheme]
  
  // Default sparkline data if not provided
  const sparkline = sparklineData || [
    Math.random() * 50 + 20,
    Math.random() * 50 + 30,
    Math.random() * 50 + 25,
    Math.random() * 50 + 40,
    Math.random() * 50 + 35,
    Math.random() * 50 + 50,
    Math.random() * 50 + 45,
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -6, scale: 1.02 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className={`
        group
        relative
        overflow-hidden
        rounded-2xl sm:rounded-3xl
        bg-gradient-to-br ${colors.bgGradient}
        border border-slate-200 dark:border-white/10
        shadow-lg hover:shadow-xl
        ${colors.glow} opacity-60
        hover:opacity-100
        transition-all duration-500
        ${className}
      `}
    >
      {/* Decorative gradient orb */}
      <div 
        className="absolute -top-16 -right-16 w-32 h-32 sm:w-40 sm:h-40 
          bg-gradient-to-br from-white/50 to-transparent
          dark:from-white/10
          rounded-full blur-3xl
          group-hover:scale-150 transition-transform duration-700"
      />
      
      {/* Content */}
      <div className="relative z-10 p-3 sm:p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          {/* Icon container with glow effect */}
          <div className={`
            relative
            w-10 h-10 sm:w-12 sm:h-12
            rounded-xl
            bg-gradient-to-br ${colors.gradient}
            flex items-center justify-center
            shadow-lg
            group-hover:scale-110 group-hover:rotate-3
            transition-all duration-300
          `}>
            <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            {/* Glow effect */}
            <div className={`
              absolute inset-0 rounded-2xl
              bg-gradient-to-br ${colors.gradient}
              blur-xl opacity-50
              group-hover:opacity-75 transition-opacity duration-300
            `} />
          </div>
          
          {/* Trend badge */}
          {trend !== 0 && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className={`
                flex items-center gap-1 px-2.5 py-1.5
                rounded-full text-xs font-bold
                ${trend > 0 
                  ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300" 
                  : "bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300"
                }
              `}
            >
              {trend > 0 ? (
                <TrendingUp className="w-3 h-3" />
              ) : (
                <TrendingDown className="w-3 h-3" />
              )}
              {Math.abs(trend)}%
            </motion.div>
          )}
        </div>
        
        {/* Value with animated counter */}
        <div className="mb-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-0.5">
            {title}
          </p>
          <p className="
            text-xl sm:text-2xl font-bold 
            text-slate-900 dark:text-white
            tracking-tight
            tabular-nums
          ">
            <AnimatedCounter value={value} prefix={prefix} suffix={suffix} />
          </p>
        </div>
        
        {/* Sparkline */}
        {sparkline && (
          <div className="mt-3 h-10 sm:h-12">
            <Sparkline data={sparkline} color={colors.sparkline} height={40} />
          </div>
        )}
        
        {/* Subtle progress indicator */}
        <div className="mt-4 flex items-center gap-2">
          <div className="flex-1 h-1 rounded-full bg-slate-200/50 dark:bg-slate-700/50 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(Math.abs(trend) * 5, 100)}%` }}
              transition={{ duration: 1, delay: 0.3 }}
              className={`h-full rounded-full bg-gradient-to-r ${colors.gradient}`}
            />
          </div>
        </div>
      </div>
      
      {/* Bottom accent line */}
      <div className={`
        absolute bottom-0 left-0 right-0 h-1
        bg-gradient-to-r ${colors.gradient}
        opacity-0 group-hover:opacity-100
        transition-opacity duration-300
      `} />
    </motion.div>
  )
}
