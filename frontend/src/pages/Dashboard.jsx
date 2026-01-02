import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { courseAPI, progressAPI } from '../services/api';
import { Play, Clock, Award, TrendingUp, BookOpen, Calendar, BarChart3 } from 'lucide-react';
import Card from '../components/UI/Card';
import Button from '../components/UI/Button';
import ProgressBar from '../components/UI/ProgressBar';
import CourseGrid from '../components/Course/CourseGrid';

const Dashboard = () => {
  const { user } = useAuth();
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [recommendedCourses, setRecommendedCourses] = useState([]);
  const [progress, setProgress] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      // Get enrolled courses from user data
      const enrolled = user?.enrolledCourses?.map(ec => ec.course) || [];
      setEnrolledCourses(enrolled);

      // Get recommended courses
      const coursesResponse = await courseAPI.getAll();
      const allCourses = coursesResponse.data;
      const recommended = allCourses.filter(course => 
        !enrolled.some(ec => ec._id === course._id)
      ).slice(0, 3);
      setRecommendedCourses(recommended);

      // Fetch progress for enrolled courses
      const progressData = {};
      for (const course of enrolled) {
        try {
          const progressResponse = await progressAPI.getProgress(course._id);
          progressData[course._id] = progressResponse.data;
        } catch (error) {
          console.error('Error fetching progress:', error);
          progressData[course._id] = { completionPercentage: 0 };
        }
      }
      setProgress(progressData);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCompletionPercentage = (courseId) => {
    return progress[courseId]?.completionPercentage || 0;
  };

  const formatTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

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
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            {getGreeting()}, {user?.name}!
          </h1>
          <p className="text-gray-600 mt-2">
            Continue your learning journey and track your progress
          </p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-3 bg-primary-100 rounded-lg">
                <BookOpen className="h-6 w-6 text-primary-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Enrolled Courses</p>
                <p className="text-2xl font-bold text-gray-900">{enrolledCourses.length}</p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-3 bg-green-100 rounded-lg">
                <Award className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Completed</p>
                <p className="text-2xl font-bold text-gray-900">
                  {enrolledCourses.filter(course => getCompletionPercentage(course._id) === 100).length}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-3 bg-blue-100 rounded-lg">
                <TrendingUp className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">In Progress</p>
                <p className="text-2xl font-bold text-gray-900">
                  {enrolledCourses.filter(course => 
                    getCompletionPercentage(course._id) > 0 && 
                    getCompletionPercentage(course._id) < 100
                  ).length}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-3 bg-purple-100 rounded-lg">
                <Clock className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Learning Time</p>
                <p className="text-2xl font-bold text-gray-900">
                  {enrolledCourses.reduce((total, course) => total + (course.totalDuration || 0), 0) / 60}h
                </p>
              </div>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Enrolled Courses */}
          <div className="lg:col-span-2">
            <Card className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold text-gray-900">Your Courses</h2>
                <Link to="/courses">
                  <Button variant="outline">Browse All Courses</Button>
                </Link>
              </div>

              {enrolledCourses.length === 0 ? (
                <div className="text-center py-12">
                  <BookOpen className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-4 text-lg font-medium text-gray-900">No courses enrolled</h3>
                  <p className="mt-2 text-gray-600">Start your learning journey by enrolling in a course.</p>
                  <Link to="/courses" className="inline-block mt-4">
                    <Button>Browse Courses</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {enrolledCourses.map((course) => {
                    const completion = getCompletionPercentage(course._id);
                    
                    return (
                      <div key={course._id} className="flex items-center space-x-4 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                        <img
                          src={course.thumbnail}
                          alt={course.title}
                          className="w-16 h-16 object-cover rounded-lg"
                        />
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-gray-900 truncate">
                            {course.title}
                          </h3>
                          <p className="text-sm text-gray-600 truncate">
                            {course.subTitle}
                          </p>
                          <div className="mt-2">
                            <ProgressBar percentage={completion} />
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-medium text-gray-900">
                            {completion}% Complete
                          </div>
                          <Link to={`/course/${course._id}`} className="inline-block mt-2">
                            <Button size="small">
                              <Play className="h-3 w-3 mr-1" />
                              {completion === 0 ? 'Start' : 'Continue'}
                            </Button>
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Recommended Courses */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Recommended for You</h3>
              <div className="space-y-4">
                {recommendedCourses.map((course) => (
                  <div key={course._id} className="flex items-center space-x-3">
                    <img
                      src={course.thumbnail}
                      alt={course.title}
                      className="w-12 h-12 object-cover rounded-lg"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-medium text-gray-900 truncate">
                        {course.title}
                      </h4>
                      <p className="text-sm text-gray-600">
                        {formatTime(course.totalDuration)}
                      </p>
                    </div>
                    <Link to={`/course/${course._id}`}>
                      <Button size="small">View</Button>
                    </Link>
                  </div>
                ))}
              </div>
            </Card>

            {/* Learning Stats */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Learning Statistics</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Courses Completed</span>
                  <span className="font-medium text-gray-900">
                    {enrolledCourses.filter(c => getCompletionPercentage(c._id) === 100).length}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Total Learning Time</span>
                  <span className="font-medium text-gray-900">
                    {Math.round(enrolledCourses.reduce((total, course) => total + (course.totalDuration || 0), 0) / 60)}h
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Average Progress</span>
                  <span className="font-medium text-gray-900">
                    {enrolledCourses.length > 0 
                      ? Math.round(enrolledCourses.reduce((sum, course) => sum + getCompletionPercentage(course._id), 0) / enrolledCourses.length)
                      : 0
                    }%
                  </span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;