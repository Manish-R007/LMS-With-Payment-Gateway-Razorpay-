import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { courseAPI } from '../../services/api';
import { Plus, BookOpen, Users, Play, Edit, Eye, EyeOff, BarChart3, AlertCircle } from 'lucide-react';
import Card from '../../components/UI/Card';
import Button from '../../components/UI/Button';
import toast from 'react-hot-toast';

const InstructorDashboard = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usingMockData, setUsingMockData] = useState(false);

  useEffect(() => {
    fetchInstructorCourses();
  }, []);

  const fetchInstructorCourses = async () => {
    try {
      const response = await courseAPI.getInstructorCourses();
      setCourses(response.data.data || []);
      
      // Check if we're using mock data by looking for mock IDs
      if (response.data.data && response.data.data.some(course => course._id?.includes('mock_'))) {
        setUsingMockData(true);
      }
    } catch (error) {
      console.error('Error fetching instructor courses:', error);
      setCourses([]);
      setUsingMockData(true);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(price);
  };

  const handlePublishCourse = async (courseId) => {
    try {
      await courseAPI.publish(courseId);
      toast.success('Course published successfully!');
      fetchInstructorCourses(); // Refresh the list
    } catch (error) {
      console.error('Error publishing course:', error);
      toast.error('Failed to publish course');
    }
  };

  // Calculate statistics
  const totalCourses = courses.length;
  const publishedCourses = courses.filter(course => course.isPublished).length;
  const draftCourses = courses.filter(course => !course.isPublished).length;
  const totalStudents = courses.reduce((total, course) => total + (course.enrolledStudents?.length || 0), 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Instructor Dashboard</h1>
            <p className="text-gray-600 mt-2">Manage your courses and track performance</p>
          </div>
          <Link to="/instructor/courses/create">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Course
            </Button>
          </Link>
        </div>

        {/* Mock Data Warning */}
        {usingMockData && (
          <Card className="p-4 mb-6 border-yellow-200 bg-yellow-50">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 text-yellow-600 mr-2" />
              <div>
                <p className="text-yellow-800 font-medium">Using Demo Mode</p>
                <p className="text-yellow-700 text-sm">
                  Course data is stored locally. Changes will be lost on page refresh.
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-3 bg-blue-100 rounded-lg">
                <BookOpen className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Courses</p>
                <p className="text-2xl font-bold text-gray-900">{totalCourses}</p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-3 bg-green-100 rounded-lg">
                <Eye className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Published</p>
                <p className="text-2xl font-bold text-gray-900">{publishedCourses}</p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-3 bg-yellow-100 rounded-lg">
                <EyeOff className="h-6 w-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Draft</p>
                <p className="text-2xl font-bold text-gray-900">{draftCourses}</p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-3 bg-purple-100 rounded-lg">
                <Users className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Students</p>
                <p className="text-2xl font-bold text-gray-900">{totalStudents}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Courses List */}
        <Card className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Your Courses</h2>
            <span className="text-sm text-gray-600">
              {totalCourses} course{totalCourses !== 1 ? 's' : ''}
            </span>
          </div>

          {courses.length === 0 ? (
            <div className="text-center py-12">
              <BookOpen className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-4 text-lg font-medium text-gray-900">No courses yet</h3>
              <p className="mt-2 text-gray-600">Create your first course to get started.</p>
              <Link to="/instructor/courses/create" className="inline-block mt-4">
                <Button>Create Your First Course</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {courses.map((course) => (
                <div key={course._id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="flex items-center space-x-4">
                    <img
                      src={course.thumbnail || 'https://via.placeholder.com/80?text=No+Thumbnail'}
                      alt={course.title}
                      className="w-16 h-16 object-cover rounded-lg"
                      onError={(e) => {
                        e.target.src = 'https://via.placeholder.com/80?text=No+Thumbnail';
                      }}
                    />
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{course.title}</h3>
                      <p className="text-sm text-gray-600">{course.subTitle || 'No description'}</p>
                      <div className="flex items-center space-x-4 mt-1">
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          course.isPublished 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {course.isPublished ? 'Published' : 'Draft'}
                        </span>
                        <span className="text-sm text-gray-600">
                          {formatPrice(course.price)}
                        </span>
                        <span className="text-sm text-gray-600">
                          {course.lectures?.length || 0} lectures
                        </span>
                        <span className="text-sm text-gray-600">
                          {course.enrolledStudents?.length || 0} students
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Link to={`/instructor/courses/${course._id}`}>
                      <Button variant="outline" size="small">
                        <Edit className="h-3 w-3 mr-1" />
                        Manage
                      </Button>
                    </Link>
                    {!course.isPublished && (
                      <Button 
                        size="small"
                        onClick={() => handlePublishCourse(course._id)}
                      >
                        <Play className="h-3 w-3 mr-1" />
                        Publish
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default InstructorDashboard;