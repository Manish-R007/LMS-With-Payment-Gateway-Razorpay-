import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { courseAPI } from '../../services/api';
import { ArrowLeft, Upload, BookOpen, DollarSign, Tag, BarChart3 } from 'lucide-react';
import Card from '../../components/UI/Card';
import Button from '../../components/UI/Button';
import toast from 'react-hot-toast';

const CreateCourse = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [thumbnail, setThumbnail] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    subTitle: '',
    description: '',
    category: '',
    level: 'Beginner',
    price: '',
  });

  const categories = [
    'Web Development',
    'Mobile Development',
    'Data Science',
    'Programming',
    'Business',
    'Design',
    'Marketing',
    'Lifestyle'
  ];

  const levels = ['Beginner', 'Intermediate', 'Advanced'];

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleThumbnailChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast.error('Please select an image file');
        return;
      }

      // Validate file size (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image size should be less than 5MB');
        return;
      }

      setThumbnail(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setThumbnailPreview(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
  e.preventDefault();
  setLoading(true);

  try {
    console.log('🔄 Starting course creation process...');
    
    const formDataObj = new FormData();
    
    // Append form data
    Object.keys(formData).forEach(key => {
      if (formData[key]) { // Only append if value exists
        formDataObj.append(key, formData[key]);
        console.log(`📝 Appending ${key}:`, formData[key]);
      }
    });

    // Append thumbnail if selected
    if (thumbnail) {
      formDataObj.append('thumbnail', thumbnail);
      console.log('📸 Appending thumbnail:', thumbnail.name);
    }

    console.log('🔄 Sending request to server...');
    const response = await courseAPI.create(formDataObj);
    
    console.log('✅ Course created successfully:', response.data);
    toast.success('Course created successfully!');
    navigate('/instructor/dashboard');
    
  } catch (error) {
    console.error('❌ Error creating course:', error);
    
    // More specific error messages
    if (error.response?.data?.message) {
      toast.error(`Failed: ${error.response.data.message}`);
    } else if (error.message === 'Network Error') {
      toast.error('Network error. Please check your connection.');
    } else {
      toast.error('Failed to create course. Please try again.');
    }
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/instructor/dashboard')}
              className="flex items-center text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft className="h-5 w-5 mr-2" />
              Back to Dashboard
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Create New Course</h1>
              <p className="text-gray-600 mt-2">Fill in the details to create your course</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Form */}
            <div className="lg:col-span-2 space-y-6">
              {/* Basic Information */}
              <Card className="p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                  <BookOpen className="h-5 w-5 mr-2 text-primary-600" />
                  Course Information
                </h2>
                
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Course Title *
                    </label>
                    <input
                      type="text"
                      name="title"
                      value={formData.title}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="e.g., Complete Web Development Bootcamp"
                      required
                      maxLength={100}
                    />
                    <p className="text-sm text-gray-500 mt-1">
                      {formData.title.length}/100 characters
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Subtitle
                    </label>
                    <input
                      type="text"
                      name="subTitle"
                      value={formData.subTitle}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="Brief description of what students will learn"
                      maxLength={200}
                    />
                    <p className="text-sm text-gray-500 mt-1">
                      {formData.subTitle.length}/200 characters
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description *
                    </label>
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleChange}
                      rows={6}
                      className="input-field"
                      placeholder="Detailed description of your course..."
                      required
                    />
                  </div>
                </div>
              </Card>

              {/* Course Details */}
              <Card className="p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                  <Tag className="h-5 w-5 mr-2 text-primary-600" />
                  Course Details
                </h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Category *
                    </label>
                    <select
                      name="category"
                      value={formData.category}
                      onChange={handleChange}
                      className="input-field"
                      required
                    >
                      <option value="">Select a category</option>
                      {categories.map(category => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Level *
                    </label>
                    <select
                      name="level"
                      value={formData.level}
                      onChange={handleChange}
                      className="input-field"
                      required
                    >
                      {levels.map(level => (
                        <option key={level} value={level}>
                          {level}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Price (INR) *
                    </label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                      <input
                        type="number"
                        name="price"
                        value={formData.price}
                        onChange={handleChange}
                        className="input-field pl-10"
                        placeholder="0.00"
                        min="0"
                        step="0.01"
                        required
                      />
                    </div>
                  </div>
                </div>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Thumbnail Upload */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Course Thumbnail</h3>
                
                <div className="space-y-4">
                  {thumbnailPreview ? (
                    <div className="relative">
                      <img
                        src={thumbnailPreview}
                        alt="Course thumbnail preview"
                        className="w-full h-48 object-cover rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setThumbnail(null);
                          setThumbnailPreview('');
                        }}
                        className="absolute top-2 right-2 bg-red-600 text-white p-1 rounded-full"
                      >
                        <span className="sr-only">Remove</span>
                        ×
                      </button>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                      <Upload className="mx-auto h-8 w-8 text-gray-400" />
                      <p className="mt-2 text-sm text-gray-600">
                        Upload course thumbnail
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        PNG, JPG, JPEG up to 5MB
                      </p>
                    </div>
                  )}
                  
                  <input
                    type="file"
                    id="thumbnail-upload"
                    accept="image/*"
                    onChange={handleThumbnailChange}
                    className="hidden"
                  />
                  <label
                    htmlFor="thumbnail-upload"
                    className="block w-full btn-secondary text-center cursor-pointer"
                  >
                    {thumbnailPreview ? 'Change Thumbnail' : 'Choose Thumbnail'}
                  </label>
                </div>
              </Card>

              {/* Publish Course */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Ready to Create</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Review your course details and create your course. You can add lectures and publish it later.
                </p>
                <Button
                  type="submit"
                  loading={loading}
                  className="w-full"
                  disabled={loading}
                >
                  Create Course
                </Button>
              </Card>

              {/* Tips */}
              <Card className="p-6 border-blue-200 bg-blue-50">
                <h3 className="text-lg font-semibold text-blue-900 mb-2">Tips</h3>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• Use a clear, descriptive title</li>
                  <li>• Choose an engaging thumbnail</li>
                  <li>• Set an appropriate price</li>
                  <li>• You can add lectures after creation</li>
                  <li>• Course will be in draft mode initially</li>
                </ul>
              </Card>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateCourse;