"use client"

import { useState, useEffect, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
import ModalPortal from "@/components/modal-portal"

type Idea = {
  idea_id: number
  title: string
  category_id: number
  priority: "low" | "medium" | "high"
  status: "idea" | "in_progress" | "completed"
  description: string
  created_by: number
  created_at: string
  updated_at: string
  // Frontend extras
  category: string
  tags: string[]
  emoji: string
  color: string
  pinned: boolean
}

import {
  Plus,
  Search,
  Filter,
  Calendar,
  Tag,
  Flag,
  CheckCircle,
  Clock,
  Lightbulb,
  Target,
  Users,
  DollarSign,
  Package,
  TrendingUp,
  Edit3,
  Trash2,
  X,
  Save,
  MoreHorizontal,
  Grid3X3,
  List,
  Calendar as CalendarIcon,
  Palette,
  Pin,
  Copy,
  Star,
  Sparkles,
  Brain,
  Zap,
  BarChart3
} from "lucide-react"

const categoryMap: Record<number, string> = {
  1: "Product",
  2: "Marketing",
  3: "Team",
  4: "Operations",
  5: "Customer"
}

const priorities = [
  { id: "high", name: "High", color: "red", icon: Flag },
  { id: "medium", name: "Medium", color: "yellow", icon: Clock },
  { id: "low", name: "Low", color: "green", icon: CheckCircle }
]

const statuses = [
  { id: "idea", name: "Idea", color: "gray" },
  { id: "in_progress", name: "In Progress", color: "blue" },
  { id: "completed", name: "Completed", color: "green" }
]

const colorThemes = {
  emerald: "from-emerald-50 to-emerald-100 border-emerald-200",
  blue: "from-blue-50 to-blue-100 border-blue-200",
  purple: "from-purple-50 to-purple-100 border-purple-200",
  orange: "from-orange-50 to-orange-100 border-orange-200",
  pink: "from-pink-50 to-pink-100 border-pink-200",
  slate: "from-slate-50 to-slate-100 border-slate-200"
}

const categoryIcons = {
  "Product": Package,
  "Marketing": TrendingUp,
  "Team": Users,
  "Operations": Target,
  "Customer": DollarSign
}

export default function IdeasPage() {
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [loadingIdeas, setLoadingIdeas] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [selectedPriority, setSelectedPriority] = useState<string | null>(null)
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid")
  const [selectedIdea, setSelectedIdea] = useState<Idea | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newIdeaForm, setNewIdeaForm] = useState({
    title: '',
    category_id: 0, // Will be updated when categories are loaded
    priority: 'medium',
    status: 'idea',
    description: ''
  })

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch categories
        const token = localStorage.getItem('token')
        if (!token) return

        const categoriesResponse = await fetch('/api/idea-categories', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        if (categoriesResponse.ok) {
          const categoryData = await categoriesResponse.json()
          setCategories(categoryData)
          if (categoryData.length > 0) {
            setNewIdeaForm(prev => ({...prev, category_id: categoryData[0].id})) // Set default to first category
          }
        } else {
          // Fallback to hardcoded categories if API fails
          const fallbackCategories = [
            { id: 1, name: "Product" },
            { id: 2, name: "Marketing" },
            { id: 3, name: "Team" },
            { id: 4, name: "Operations" },
            { id: 5, name: "Customer" }
          ]
          setCategories(fallbackCategories)
        }

        // Fetch ideas
        const ideasResponse = await fetch('/api/ideas', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        if (ideasResponse.ok) {
          const data = await ideasResponse.json()
          setIdeas(data)
        }
      } catch (error) {
        console.error('Failed to fetch categories or ideas:', error)
      } finally {
        setLoadingIdeas(false)
      }
    }
    fetchData()
  }, [])

  const filterCategories = useMemo(() => [
    { id: "all", name: "All Ideas", icon: Lightbulb, count: ideas.length },
    ...categories.map(cat => ({
      id: cat.name.toLowerCase(),
      name: cat.name,
      icon: categoryIcons[cat.name.toLowerCase() as keyof typeof categoryIcons] || Lightbulb,
      count: ideas.filter(i => i.category === cat.name).length
    }))
  ], [ideas, categories])

  const filteredIdeas = useMemo(() => {
    let filtered = ideas

    if (selectedCategory !== "all") {
      filtered = filtered.filter(idea => idea.category.toLowerCase() === selectedCategory)
    }

    if (selectedTags.length > 0) {
      filtered = filtered.filter(idea =>
        selectedTags.some(tag => idea.tags.includes(tag))
      )
    }

    if (selectedPriority) {
      filtered = filtered.filter(idea => idea.priority === selectedPriority)
    }

    if (selectedStatus) {
      filtered = filtered.filter(idea => idea.status === selectedStatus)
    }

    if (searchQuery) {
      filtered = filtered.filter(idea =>
        idea.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        idea.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        idea.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    }

    return filtered
  }, [ideas, selectedCategory, selectedTags, selectedPriority, selectedStatus, searchQuery])

  const ideaStats = useMemo(() => {
    const totalIdeas = ideas.length
    const completedIdeas = ideas.filter(idea => idea.status === 'completed').length
    const inProgressIdeas = ideas.filter(idea => idea.status === 'in_progress').length
    const highPriorityIdeas = ideas.filter(idea => idea.priority === 'high').length
    const pinnedIdeas = ideas.filter(idea => idea.pinned).length

    // Calculate category counts
    const categoryCounts: Record<string, number> = {}
    ideas.forEach(idea => {
      const category = idea.category?.toLowerCase() || 'uncategorized'
      categoryCounts[category] = (categoryCounts[category] || 0) + 1
    })

    return {
      totalIdeas,
      completedIdeas,
      inProgressIdeas,
      highPriorityIdeas,
      pinnedIdeas,
      completionRate: totalIdeas > 0 ? Math.round((completedIdeas / totalIdeas) * 100) : 0,
      ...categoryCounts
    }
  }, [ideas])


  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/idea-categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: newCategoryName.trim() }),
      });

      if (response.ok) {
        const result = await response.json();
        // Add the new category to the list
        setCategories(prev => [...prev, { id: result.category.category_id, name: result.category.name }]);
        // Set the newly created category as the selected category in the form
        setNewIdeaForm(prev => ({ ...prev, category_id: result.category.category_id }));
        setNewCategoryName('');
        setIsCategoryModalOpen(false);
      } else {
        const error = await response.json();
        alert(`Error creating category: ${error.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Failed to create category:', error);
      alert('Failed to create category. Please try again.');
    }
  }

  const handleCreateIdea = async (ideaData: { title: string; category_id: number; priority: string; status: string; description: string }) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/ideas', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: ideaData.title,
          category_id: ideaData.category_id,
          priority: ideaData.priority,
          status: ideaData.status,
          description: ideaData.description,
          // created_by is automatically set by the backend using req.user.id
        }),
      })
      if (response.ok) {
        const newIdea = await response.json()
        setIdeas([...ideas, {
          ...newIdea.idea,
          category: categoryMap[newIdea.idea.category_id as number] || "Other",
          tags: [],
          emoji: '💡',
          color: 'blue',
          pinned: false,
        }])
        setIsCreateModalOpen(false)
      } else {
        const error = await response.json();
        if (error.message && error.message.includes("Category does not exist")) {
          // Ask user if they want to create the category
          if (confirm("Selected category doesn't exist. Would you like to create it?")) {
            setIsCategoryModalOpen(true);
          }
        } else {
          alert(`Error creating idea: ${error.message || 'Unknown error'}`);
        }
      }
    } catch (error) {
      console.error('Failed to create idea:', error)
      alert('Failed to create idea. Please try again.');
    }
  }

  const handleOpenCreateModal = () => {
    setIsCreateModalOpen(true)
  }

  const handleEditIdea = (idea: Idea) => {
    setSelectedIdea(idea)
    setIsModalOpen(true)
  }

  const handleDeleteIdea = async (id: number) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/ideas/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      if (response.ok) {
        setIdeas(ideas.filter(idea => idea.idea_id !== id))
      }
    } catch (error) {
      console.error('Failed to delete idea:', error)
    }
  }

  const handlePinIdea = (id: number) => {
    setIdeas(ideas.map(idea =>
      idea.idea_id === id ? { ...idea, pinned: !idea.pinned } : idea
    ))
  }

  const handleDuplicateIdea = (idea: Idea) => {
    // For now, just local duplicate, but could call API
    const newIdea: Idea = {
      ...idea,
      idea_id: Math.max(...ideas.map(i => i.idea_id)) + 1,
      title: `${idea.title} (Copy)`,
      pinned: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
    setIdeas([...ideas, newIdea])
  }

  return (
    <div className="min-h-screen">
      <div className="p-8 md:p-12 space-y-8">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-4xl font-bold bg-linear-to-r from-slate-900 to-slate-600 dark:from-white dark:to-slate-300 bg-clip-text text-transparent mb-2">
              Ideas & Innovation Hub
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-lg">
              Transform your creative thoughts into actionable business strategies
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.05, boxShadow: "0 20px 40px rgba(0,0,0,0.1)" }}
            whileTap={{ scale: 0.95 }}
            onClick={handleOpenCreateModal}
            className="flex items-center gap-3 px-8 py-4 bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-2xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
          >
            <Plus size={24} />
            New Idea
          </motion.button>
        </motion.div>

        {/* KPI Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6"
        >
          {[
            {
              title: "Total Ideas",
              value: ideaStats.totalIdeas,
              icon: Lightbulb,
              color: "from-amber-500 to-orange-500",
              bgColor: "from-amber-50 to-orange-100 dark:from-amber-900/20 dark:to-orange-800/20"
            },
            {
              title: "In Progress",
              value: ideaStats.inProgressIdeas,
              icon: Zap,
              color: "from-blue-500 to-indigo-500",
              bgColor: "from-blue-50 to-indigo-100 dark:from-blue-900/20 dark:to-indigo-800/20"
            },
            {
              title: "Completed",
              value: ideaStats.completedIdeas,
              icon: CheckCircle,
              color: "from-emerald-500 to-green-500",
              bgColor: "from-emerald-50 to-green-100 dark:from-emerald-900/20 dark:to-green-800/20"
            },
            {
              title: "High Priority",
              value: ideaStats.highPriorityIdeas,
              icon: Flag,
              color: "from-red-500 to-pink-500",
              bgColor: "from-red-50 to-pink-100 dark:from-red-900/20 dark:to-pink-800/20"
            },
            {
              title: "Completion Rate",
              value: `${ideaStats.completionRate}%`,
              icon: BarChart3,
              color: "from-slate-500 to-slate-600",
              bgColor: "from-slate-50 to-slate-100 dark:from-slate-900/20 dark:to-slate-800/20"
            }
          ].map((stat, index) => (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.1 }}
              whileHover={{ y: -5, scale: 1.02 }}
              className={`bg-linear-to-br ${stat.bgColor} backdrop-blur-xl border border-white/20 dark:border-white/10 rounded-3xl p-6 shadow-xl shadow-black/5 hover:shadow-2xl transition-all duration-300`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 bg-gradient-to-br ${stat.color} rounded-2xl flex items-center justify-center shadow-lg`}>
                  <stat.icon size={24} className="text-white" />
                </div>
                <div className={`flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r ${stat.color} text-white text-xs font-semibold`}>
                  <Clock size={12} />
                  Live
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-slate-600 dark:text-slate-400 text-sm font-medium">{stat.title}</p>
                <p className="text-3xl font-bold text-slate-900 dark:text-white">{stat.value}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Filters and View Toggle */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-white/20 dark:border-slate-700/50 rounded-3xl p-6 shadow-xl shadow-black/5"
        >
          <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-center justify-between">
            <div className="flex flex-col sm:flex-row gap-4 flex-1">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
                <input
                  type="text"
                  placeholder="Search ideas..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                />
              </div>

              {/* Category Filter */}
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              >
                <option value="all">All Categories</option>
                {Object.keys(ideaStats).filter(key => key.includes('category')).map(category => (
                  <option key={category} value={category.toLowerCase()}>{category}</option>
                ))}
              </select>

              {/* Priority Filter */}
              <select
                value={selectedPriority || ""}
                onChange={(e) => setSelectedPriority(e.target.value || null)}
                className="px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              >
                <option value="">All Priorities</option>
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>

              {/* Status Filter */}
              <select
                value={selectedStatus || ""}
                onChange={(e) => setSelectedStatus(e.target.value || null)}
                className="px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              >
                <option value="">All Statuses</option>
                <option value="idea">Idea</option>
                <option value="planning">Planning</option>
                <option value="researching">Researching</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div className="flex items-center gap-3">
              {/* View Toggle */}
              <div className="flex bg-slate-100 dark:bg-slate-700 rounded-2xl p-1">
                <button
                  onClick={() => setViewMode("grid")}
                  className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                    viewMode === "grid"
                      ? "bg-white dark:bg-slate-600 shadow-lg text-slate-900 dark:text-white"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Grid3X3 size={16} className="inline mr-2" />
                  Cards
                </button>
                <button
                  onClick={() => setViewMode("table")}
                  className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                    viewMode === "table"
                      ? "bg-white dark:bg-slate-600 shadow-lg text-slate-900 dark:text-white"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <List size={16} className="inline mr-2" />
                  Table
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Ideas Display */}
        <AnimatePresence mode="wait">
          {viewMode === "grid" ? (
            <motion.div
              key="grid"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            >
              {loadingIdeas ? (
                <p className="text-muted-foreground text-center py-8 col-span-full">Loading ideas...</p>
              ) : filteredIdeas.length === 0 ? (
                <p className="text-muted-foreground text-center py-8 col-span-full">No ideas found</p>
              ) : (
                filteredIdeas.map((idea, index) => {
                  const IconComponent = categoryIcons[idea.category as keyof typeof categoryIcons] || Lightbulb

                  return (
                    <motion.div
                      key={idea.idea_id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      whileHover={{ y: -8, scale: 1.02 }}
                      className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border-2 rounded-3xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 border-white/20 dark:border-slate-700/50 cursor-pointer group"
                      onClick={() => handleEditIdea(idea)}
                    >
                      {/* Header */}
                      <div className="flex items-center justify-between mb-4">
                        <div className="w-12 h-12 bg-slate-100 dark:bg-slate-700 rounded-2xl flex items-center justify-center shadow-lg">
                          <IconComponent size={24} className="text-slate-600 dark:text-slate-400" />
                        </div>
                        <div className="flex items-center gap-2">
                          {idea.pinned && <Pin size={16} className="text-amber-500 fill-amber-500" />}
                          <div className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            idea.priority === 'high' ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400' :
                            idea.priority === 'medium' ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400' :
                            'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                          }`}>
                            {idea.priority}
                          </div>
                        </div>
                      </div>

                      {/* Content */}
                      <div className="space-y-4">
                        <div>
                          <h3 className="font-bold text-lg text-slate-900 dark:text-white line-clamp-2 mb-2">
                            {idea.title}
                          </h3>
                          <p className="text-slate-600 dark:text-slate-400 text-sm line-clamp-3">
                            {idea.description}
                          </p>
                        </div>

                        {/* Tags */}
                        <div className="flex flex-wrap gap-2">
                          {idea.tags.slice(0, 3).map((tag) => (
                            <span key={tag} className="px-3 py-1 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs rounded-full">
                              #{tag}
                            </span>
                          ))}
                          {idea.tags.length > 3 && (
                            <span className="px-3 py-1 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs rounded-full">
                              +{idea.tags.length - 3}
                            </span>
                          )}
                        </div>

                        {/* Status and Actions */}
                        <div className="flex items-center justify-between pt-2">
                          <div className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            idea.status === 'completed' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' :
                            idea.status === 'in_progress' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400' :
                            'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                          }`}>
                            {statuses.find(s => s.id === idea.status)?.name || idea.status}
                          </div>

                          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={(e) => {
                                e.stopPropagation()
                                handleDuplicateIdea(idea)
                              }}
                              className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl text-slate-600 dark:text-slate-400 transition-colors"
                              title="Duplicate Idea"
                            >
                              <Copy size={16} />
                            </motion.button>
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={(e) => {
                                e.stopPropagation()
                                handleDeleteIdea(idea.idea_id)
                              }}
                              className="p-2 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-xl text-red-600 dark:text-red-400 transition-colors"
                              title="Delete Idea"
                            >
                              <Trash2 size={16} />
                            </motion.button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )
                })
              )}
            </motion.div>
          ) : (
            <motion.div
              key="table"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-white/20 dark:border-slate-700/50 rounded-3xl overflow-hidden shadow-xl"
            >
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50/50 dark:bg-slate-700/50">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900 dark:text-white">Title</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900 dark:text-white">Category</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900 dark:text-white">Priority</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900 dark:text-white">Status</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900 dark:text-white">Tags</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900 dark:text-white">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredIdeas.map((idea, index) => (
                      <motion.tr
                        key={idea.idea_id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: index * 0.02 }}
                        className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50/50 dark:hover:bg-slate-700/50 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-slate-100 dark:bg-slate-700 rounded-lg flex items-center justify-center">
                              <span className="text-sm">{idea.emoji}</span>
                            </div>
                            <span className="font-medium text-slate-900 dark:text-white">{idea.title}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">{idea.category}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                            idea.priority === 'high' ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400' :
                            idea.priority === 'medium' ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400' :
                            'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                          }`}>
                            {idea.priority}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                            idea.status === 'completed' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' :
                            idea.status === 'in_progress' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400' :
                            'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                          }`}>
                            {statuses.find(s => s.id === idea.status)?.name || idea.status}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-1">
                            {idea.tags.slice(0, 2).map((tag) => (
                              <span key={tag} className="px-2 py-1 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs rounded-full">
                                {tag}
                              </span>
                            ))}
                            {idea.tags.length > 2 && (
                              <span className="px-2 py-1 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs rounded-full">
                                +{idea.tags.length - 2}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => handleEditIdea(idea)}
                              className="p-2 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400 transition-colors"
                              title="Edit Idea"
                            >
                              <Edit3 size={18} />
                            </motion.button>
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => handleDuplicateIdea(idea)}
                              className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl text-slate-600 dark:text-slate-400 transition-colors"
                              title="Duplicate Idea"
                            >
                              <Copy size={18} />
                            </motion.button>
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => handleDeleteIdea(idea.idea_id)}
                              className="p-2 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-xl text-red-600 dark:text-red-400 transition-colors"
                              title="Delete Idea"
                            >
                              <Trash2 size={18} />
                            </motion.button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Empty State */}
        {filteredIdeas.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16"
          >
            <div className="w-24 h-24 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-6">
              <Lightbulb size={48} className="text-slate-400" />
            </div>
            <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">No ideas found</h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              {searchQuery || selectedCategory !== "all" || selectedPriority || selectedStatus
                ? "Try adjusting your filters or search terms"
                : "Get started by creating your first business idea"}
            </p>
            {!searchQuery && selectedCategory === "all" && !selectedPriority && !selectedStatus && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsCreateModalOpen(true)}
                className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-semibold transition-colors"
              >
                Create Your First Idea
              </motion.button>
            )}
          </motion.div>
        )}

        {/* Create Idea Modal */}
        <ModalPortal>
          <AnimatePresence>
            {isCreateModalOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[999999] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
                onClick={() => setIsCreateModalOpen(false)}
              >
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  className="z-[1000000] bg-white dark:bg-slate-800 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl border border-white/20 dark:border-slate-700/50"
                  onClick={(e) => e.stopPropagation()}
                >
                <div className="p-8">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Create New Idea</h2>
                      <p className="text-slate-600 dark:text-slate-400 mt-1">Transform your thoughts into actionable business strategies</p>
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.1, rotate: 90 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setIsCreateModalOpen(false)}
                      className="p-3 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-2xl transition-colors"
                    >
                      <X size={24} className="text-slate-500" />
                    </motion.button>
                  </div>

                  <form className="space-y-6" onSubmit={(e) => {
                    e.preventDefault()
                    handleCreateIdea(newIdeaForm)
                    setNewIdeaForm({
                      title: '',
                      category_id: 1,
                      priority: 'medium',
                      status: 'idea',
                      description: ''
                    })
                  }}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                          Title *
                        </label>
                        <input
                          type="text"
                          value={newIdeaForm.title}
                          onChange={(e) => setNewIdeaForm({...newIdeaForm, title: e.target.value})}
                          className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                          placeholder="Enter idea title"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                          Category *
                        </label>
                        <div className="flex gap-2">
                          <select
                            value={newIdeaForm.category_id}
                            onChange={(e) => setNewIdeaForm({...newIdeaForm, category_id: Number(e.target.value)})}
                            className="flex-1 px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                          >
                            {categories.map(cat => (
                              <option key={cat.id} value={cat.id}>{cat.name}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => setIsCategoryModalOpen(true)}
                            className="px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-2xl font-semibold transition-colors whitespace-nowrap"
                          >
                            + Add
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                          Priority
                        </label>
                        <select
                          value={newIdeaForm.priority}
                          onChange={(e) => setNewIdeaForm({...newIdeaForm, priority: e.target.value})}
                          className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                          Status
                        </label>
                        <select
                          value={newIdeaForm.status}
                          onChange={(e) => setNewIdeaForm({...newIdeaForm, status: e.target.value})}
                          className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                        >
                          {statuses.map(status => (
                            <option key={status.id} value={status.id}>{status.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                        Description *
                      </label>
                      <textarea
                        value={newIdeaForm.description}
                        onChange={(e) => setNewIdeaForm({...newIdeaForm, description: e.target.value})}
                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 resize-none"
                        rows={4}
                        placeholder="Describe your idea in detail..."
                        required
                      />
                    </div>


                    <div className="flex justify-end gap-4 pt-6 border-t border-slate-200 dark:border-slate-700">
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setIsCreateModalOpen(false)}
                        className="px-6 py-3 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors font-medium"
                      >
                        Cancel
                      </motion.button>
                      <motion.button
                        type="submit"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="px-8 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-semibold shadow-sm hover:shadow-md transition-all duration-300"
                      >
                        Create Idea
                      </motion.button>
                    </div>
                  </form>
                </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </ModalPortal>

        {/* Edit Idea Modal */}
        <ModalPortal>
          <AnimatePresence>
            {isModalOpen && selectedIdea && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[999999] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
                onClick={() => setIsModalOpen(false)}
              >
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  className="z-[1000000] bg-white dark:bg-slate-800 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl border border-white/20 dark:border-slate-700/50"
                  onClick={(e) => e.stopPropagation()}
                >
                <div className="p-8">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{selectedIdea.emoji}</span>
                      <div>
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{selectedIdea.title}</h2>
                        <p className="text-slate-600 dark:text-slate-400">{selectedIdea.category}</p>
                      </div>
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.1, rotate: 90 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setIsModalOpen(false)}
                      className="p-3 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-2xl transition-colors"
                    >
                      <X size={24} className="text-slate-500" />
                    </motion.button>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Description</label>
                      <div className="bg-slate-50 dark:bg-slate-700/50 rounded-2xl p-4 min-h-[120px] text-slate-900 dark:text-white">
                        {selectedIdea.description}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Priority</label>
                        <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${
                          selectedIdea.priority === 'high' ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400' :
                          selectedIdea.priority === 'medium' ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400' :
                          'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                        }`}>
                          <Flag size={14} />
                          {selectedIdea.priority}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Status</label>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                          <CheckCircle size={14} />
                          {statuses.find(s => s.id === selectedIdea.status)?.name}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Tags</label>
                      <div className="flex flex-wrap gap-2">
                        {selectedIdea.tags.map((tag) => (
                          <span key={tag} className="px-3 py-1 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-sm rounded-full">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-slate-200 dark:border-slate-700">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setIsModalOpen(false)}
                      className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors"
                    >
                      Close
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-semibold transition-colors flex items-center gap-2"
                    >
                      <Edit3 size={16} />
                      Edit
                    </motion.button>
                  </div>
                </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </ModalPortal>

        {/* Category Modal */}
        <ModalPortal>
          <AnimatePresence>
            {isCategoryModalOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[999999] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
                onClick={() => setIsCategoryModalOpen(false)}
              >
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  className="z-[1000000] bg-white dark:bg-slate-800 rounded-2xl p-6 w-full max-w-md"
                  onClick={(e) => e.stopPropagation()}
                >
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Add New Category</h3>

                <div className="mb-6">
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Category Name
                  </label>
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    placeholder="Enter category name"
                    autoFocus
                  />
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsCategoryModalOpen(false)}
                    className="px-6 py-2 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-2xl font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleCreateCategory}
                    className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-2xl font-semibold transition-colors"
                  >
                    Create Category
                  </button>
                </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </ModalPortal>
      </div>
    </div>
  )

}
