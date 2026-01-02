import React, { useState, useEffect } from 'react';
import { Search, Filter, Grid, List, X } from 'lucide-react';
import { courseAPI } from '../services/api';
import Card from '../components/UI/Card';
import Button from '../components/UI/Button';
import CourseGrid from '../components/Course/CourseGrid';

const Courses = () => {
  const [courses, setCourses] = useState([]);
  const [filteredCourses, setFilteredCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    category: '',
    level: '',
    price: ''
  });
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState('grid');

  const categories = ['Web Development', 'Backend Development', 'Programming', 'Data Science', 'Mobile Development'];
  const levels = ['Beginner', 'Intermediate', 'Advanced'];
  const priceRanges = [
    { value: 'free', label: 'Free' },
    { value: 'paid', label: 'Paid' },
    { value: '0-1000', label: 'Under ₹1000' },
    { value: '1000-3000', label: '₹1000 - ₹3000' },
    { value: '3000+', label: 'Over ₹3000' }
  ];

  useEffect(() => {
    fetchCourses();
  }, []);

  useEffect(() => {
    filterCourses();
  }, [courses, searchTerm, filters]);

  const fetchCourses = async () => {
  try {
    setLoading(true);
    const response = await courseAPI.getAll();
    
    console.log('📚 Full API Response:', response);
    console.log('📚 Response Data:', response.data);
    
    // Handle the API response structure
    let coursesData = [];
    
    if (response.data && response.data.success) {
      // Structure: { success: true, data: [...courses], pagination: {...} }
      coursesData = response.data.data || [];
    } else if (Array.isArray(response.data)) {
      // Structure: [...courses] (direct array)
      coursesData = response.data;
    } else if (response.data && Array.isArray(response.data.data)) {
      // Structure: { data: [...courses] }
      coursesData = response.data.data;
    } else {
      // Fallback: try to find courses array in response
      coursesData = response.data?.courses || response.data?.items || [];
    }
    
    console.log('📚 Extracted Courses:', coursesData);
    console.log('📚 Is Array:', Array.isArray(coursesData));
    console.log('📚 Courses Count:', coursesData.length);
    
    setCourses(coursesData);
  } catch (error) {
    console.error('Error fetching courses:', error);
    setCourses([]); // Always set to empty array on error
  } finally {
    setLoading(false);
  }
};
  const filterCourses = () => {
    let filtered = courses;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(course =>
        course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.category.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Category filter
    if (filters.category) {
      filtered = filtered.filter(course => course.category === filters.category);
    }

    // Level filter
    if (filters.level) {
      filtered = filtered.filter(course => course.level === filters.level);
    }

    // Price filter
    if (filters.price) {
      switch (filters.price) {
        case 'free':
          filtered = filtered.filter(course => course.price === 0);
          break;
        case 'paid':
          filtered = filtered.filter(course => course.price > 0);
          break;
        case '0-1000':
          filtered = filtered.filter(course => course.price > 0 && course.price <= 1000);
          break;
        case '1000-3000':
          filtered = filtered.filter(course => course.price > 1000 && course.price <= 3000);
          break;
        case '3000+':
          filtered = filtered.filter(course => course.price > 3000);
          break;
      }
    }

    setFilteredCourses(filtered);
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === prev[key] ? '' : value
    }));
  };

  const clearFilters = () => {
    setFilters({
      category: '',
      level: '',
      price: ''
    });
    setSearchTerm('');
  };

  const hasActiveFilters = searchTerm || Object.values(filters).some(filter => filter !== '');

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">All Courses</h1>
          <p className="text-gray-600">Discover your next learning adventure</p>
        </div>

        {/* Search and Filter Bar */}
        <Card className="p-4 mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            {/* Search */}
            <div className="flex-1 max-w-md">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                <input
                  type="text"
                  placeholder="Search courses..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input-field pl-10 pr-4"
                />
              </div>
            </div>

            {/* View Mode and Filter Toggle */}
            <div className="flex items-center space-x-4">
              {/* View Mode Toggle */}
              <div className="flex border border-gray-300 rounded-lg overflow-hidden">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 ${viewMode === 'grid' ? 'bg-primary-600 text-white' : 'text-gray-600'}`}
                >
                  <Grid className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 ${viewMode === 'list' ? 'bg-primary-600 text-white' : 'text-gray-600'}`}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>

              {/* Filter Toggle */}
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center"
              >
                <Filter className="h-4 w-4 mr-2" />
                Filters
                {hasActiveFilters && (
                  <span className="ml-2 bg-primary-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {Object.values(filters).filter(f => f).length + (searchTerm ? 1 : 0)}
                  </span>
                )}
              </Button>
            </div>
          </div>

          {/* Filters Panel */}
          {showFilters && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-medium text-gray-900">Filters</h3>
                {hasActiveFilters && (
                  <button
                    onClick={clearFilters}
                    className="text-sm text-primary-600 hover:text-primary-700 flex items-center"
                  >
                    <X className="h-4 w-4 mr-1" />
                    Clear all
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Category Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category
                  </label>
                  <div className="space-y-2">
                    {categories.map(category => (
                      <button
                        key={category}
                        onClick={() => handleFilterChange('category', category)}
                        className={`block w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                          filters.category === category
                            ? 'bg-primary-100 text-primary-700'
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        {category}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Level Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Level
                  </label>
                  <div className="space-y-2">
                    {levels.map(level => (
                      <button
                        key={level}
                        onClick={() => handleFilterChange('level', level)}
                        className={`block w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                          filters.level === level
                            ? 'bg-primary-100 text-primary-700'
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Price Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Price
                  </label>
                  <div className="space-y-2">
                    {priceRanges.map(range => (
                      <button
                        key={range.value}
                        onClick={() => handleFilterChange('price', range.value)}
                        className={`block w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                          filters.price === range.value
                            ? 'bg-primary-100 text-primary-700'
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        {range.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </Card>

        {/* Results Info */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <p className="text-gray-600">
              Showing <span className="font-semibold text-gray-900">{filteredCourses.length}</span> courses
              {hasActiveFilters && ' (filtered)'}
            </p>
          </div>
        </div>

        {/* Courses Grid/List */}
        <CourseGrid courses={filteredCourses} loading={loading} />

        {/* No Results */}
        {!loading && filteredCourses.length === 0 && (
          <Card className="text-center py-12">
            <div className="max-w-md mx-auto">
              <Search className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-4 text-lg font-medium text-gray-900">No courses found</h3>
              <p className="mt-2 text-gray-600">
                {hasActiveFilters
                  ? 'Try adjusting your search or filters to find what you are looking for.'
                  : 'No courses are available at the moment. Please check back later.'
                }
              </p>
              {hasActiveFilters && (
                <Button onClick={clearFilters} className="mt-4">
                  Clear all filters
                </Button>
              )}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Courses;