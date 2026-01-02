import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { courseAPI, certificateAPI, progressAPI, api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Clock, 
  Users, 
  Star, 
  Play, 
  CheckCircle, 
  BookOpen, 
  BarChart3,
  ArrowLeft,
  FileText,
  User,
  Award,
  Download,
  Eye,
  Calendar,
  X,
  CheckSquare,
  Square,
  AlertCircle,
  Shield,
  Info
} from 'lucide-react';
import Card from '../components/UI/Card';
import Button from '../components/UI/Button';
import ProgressBar from '../components/UI/ProgressBar';
import RazorpayButton from '../components/Payment/RazorpayButton.jsx';
import VideoPlayer from '../components/video/VideoPlayer';
import toast from 'react-hot-toast';

const CourseDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [course, setCourse] = useState(null);
  const [lectures, setLectures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [certificateStatus, setCertificateStatus] = useState(null);
  const [generatingCertificate, setGeneratingCertificate] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [selectedLecture, setSelectedLecture] = useState(null);
  const [checkingEnrollment, setCheckingEnrollment] = useState(false);
  const [lectureProgress, setLectureProgress] = useState({});
  const [updatingProgress, setUpdatingProgress] = useState(null);
  const [debugMode, setDebugMode] = useState(false);
  const [checkingRequirements, setCheckingRequirements] = useState(false);

  useEffect(() => {
    fetchCourseData();
  }, [id]);

  useEffect(() => {
    if (user && id) {
      checkEnrollmentStatus();
    }
  }, [user, id]);

  useEffect(() => {
    if (isEnrolled && user && id) {
      fetchCertificateStatus();
      fetchLectureProgress();
    }
  }, [isEnrolled, user, id]);

  const fetchCourseData = async () => {
    try {
      console.log('📚 Fetching course data for:', id);
      
      const [courseResponse, lecturesResponse] = await Promise.all([
        courseAPI.getById(id),
        courseAPI.getLectures(id)
      ]);
      
      console.log('📚 Course response:', courseResponse);
      console.log('📚 Lectures response:', lecturesResponse);
      
      const courseData = courseResponse.data?.data || courseResponse.data;
      const lecturesData = lecturesResponse.data?.data || lecturesResponse.data || [];
      
      setCourse(courseData);
      setLectures(lecturesData);
      
    } catch (error) {
      console.error('Error fetching course data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLectureProgress = async () => {
    if (!isEnrolled || !user) return;
    
    try {
      console.log('📊 Fetching lecture progress for course:', id);
      const response = await progressAPI.getProgress(id);
      const progressData = response.data?.data || response.data;
      
      if (progressData && progressData.lectureProgress) {
        // Create a map of lecture completion status
        const progressMap = {};
        progressData.lectureProgress.forEach(lp => {
          // Handle both string IDs and object references
          const lectureId = lp.lecture?._id || lp.lecture;
          if (lectureId) {
            progressMap[lectureId] = lp.isCompleted;
          }
        });
        setLectureProgress(progressMap);
        console.log('✅ Lecture progress loaded from backend:', progressMap);
      }
    } catch (error) {
      console.error('❌ Error fetching lecture progress:', error);
      // Fallback to localStorage if backend fails
      const savedProgress = localStorage.getItem(`courseProgress_${id}`);
      if (savedProgress) {
        setLectureProgress(JSON.parse(savedProgress));
        console.log('🔄 Using localStorage as fallback');
      }
    }
  };

  const checkEnrollmentStatus = async () => {
    if (!user || !id) return;
    
    setCheckingEnrollment(true);
    try {
      console.log('🔍 Checking enrollment status for course:', id);
      
      const enrolledCoursesResponse = await courseAPI.getEnrolledCourses();
      const enrolledCourses = enrolledCoursesResponse.data?.data || enrolledCoursesResponse.data || [];
      
      const enrolled = enrolledCourses.some(enrolledCourse => 
        enrolledCourse.course?._id === id || 
        enrolledCourse.course === id ||
        enrolledCourse._id === id
      );
      
      console.log('✅ Enrollment check result:', enrolled);
      setIsEnrolled(enrolled);
      
    } catch (error) {
      console.error('❌ Error checking enrollment status:', error);
      
      const localEnrolled = user?.enrolledCourses?.some(ec => 
        ec.course?._id === id || ec.course === id
      ) || false;
      
      console.log('🔄 Using local enrollment check:', localEnrolled);
      setIsEnrolled(localEnrolled);
    } finally {
      setCheckingEnrollment(false);
    }
  };

  const fetchCertificateStatus = async () => {
    try {
      console.log('🔄 Fetching certificate status for course:', id);
      
      const response = await certificateAPI.getCourseCertificateStatus(id);
      console.log('✅ Certificate status response:', response.data);
      
      if (response.data && response.data.data) {
        setCertificateStatus(response.data.data);
      }
    } catch (error) {
      console.error('❌ Certificate status error:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data
      });
      
      // Create fallback status
      const completionPercentage = getCompletionPercentage();
      const fallbackStatus = {
        isEligible: completionPercentage >= 80,
        isCompleted: completionPercentage === 100,
        completionPercentage: completionPercentage,
        minimumRequired: 80,
        hasCertificate: false,
        certificate: null,
        certificateEnabled: true,
        isEnrolled: true,
        message: "Using local progress data"
      };
      
      setCertificateStatus(fallbackStatus);
    }
  };

  const handleEnrollmentSuccess = async () => {
    console.log('✅ Enrollment successful, refreshing status...');
    await checkEnrollmentStatus();
    await fetchCourseData();
    await fetchCertificateStatus();
    await fetchLectureProgress();
  };

  const handlePlayLecture = (lecture) => {
    console.log('🎬 Playing lecture:', lecture);
    console.log('🎬 Video URL:', lecture.videoUrl);
    
    if (!lecture.videoUrl) {
      alert('This lecture does not have a video file yet.');
      return;
    }
    
    setSelectedLecture(lecture);
    setShowVideoModal(true);
  };

  const toggleLectureCompletion = async (lectureId, currentStatus) => {
    if (!isEnrolled) {
      alert('Please enroll in the course to mark lectures as completed.');
      return;
    }

    if (!user) {
      alert('Please log in to mark lectures as complete.');
      return;
    }

    setUpdatingProgress(lectureId);
    
    try {
      const newStatus = !currentStatus;
      console.log(`🔄 Toggling lecture ${lectureId} from ${currentStatus} to ${newStatus}`);
      
      // Always call the API
      const response = await progressAPI.markLectureComplete(id, lectureId);
      console.log('✅ API Response:', response.data);
      
      // Update local state
      const updatedProgress = {
        ...lectureProgress,
        [lectureId]: response.data.data?.progress?.lectureProgress?.find(lp => 
          lp.lecture?._id === lectureId || lp.lecture === lectureId
        )?.isCompleted || newStatus
      };
      
      setLectureProgress(updatedProgress);
      
      // Save to localStorage as backup
      localStorage.setItem(`courseProgress_${id}`, JSON.stringify(updatedProgress));
      
      // Refresh certificate status
      await fetchCertificateStatus();
      
      toast.success(`Lecture ${newStatus ? 'marked as complete' : 'marked as incomplete'}`);
      
    } catch (error) {
      console.error('❌ Error updating lecture progress:', error);
      
      // Fallback to localStorage
      const newStatus = !currentStatus;
      const updatedProgress = {
        ...lectureProgress,
        [lectureId]: newStatus
      };
      setLectureProgress(updatedProgress);
      localStorage.setItem(`courseProgress_${id}`, JSON.stringify(updatedProgress));
      
      // Update local certificate status
      const completionPercentage = getCompletionPercentage();
      setCertificateStatus(prev => ({
        ...prev,
        completionPercentage: completionPercentage,
        isEligible: completionPercentage >= (prev?.minimumRequired || 80),
        isCompleted: completionPercentage === 100
      }));
      
      toast.error(`Failed to update progress: ${error.message}`);
    } finally {
      setUpdatingProgress(null);
    }
  };

  const preCheckCertificateRequirements = async () => {
    setCheckingRequirements(true);
    try {
      console.log('🔍 Pre-checking certificate requirements...');
      
      // 1. Check if user is enrolled (using existing state)
      if (!isEnrolled) {
        return {
          success: false,
          message: 'You are not enrolled in this course.',
          canEnroll: true
        };
      }
      
      // 2. Check if certificate is enabled for this course
      const certificateEnabled = course?.certificate?.isEnabled || 
                                 certificateStatus?.certificateEnabled || 
                                 true;
      
      if (!certificateEnabled) {
        return {
          success: false,
          message: 'Certificate is not enabled for this course.',
          canEnroll: false
        };
      }
      
      // 3. Get current progress
      let completionPercentage;
      let isCompleted;
      
      try {
        const progressInfo = await progressAPI.getProgress(id);
        completionPercentage = progressInfo.data.data?.completionPercentage || getCompletionPercentage();
        isCompleted = progressInfo.data.data?.isCompleted || (completionPercentage === 100);
        console.log('📊 Progress from API:', { completionPercentage, isCompleted });
      } catch (error) {
        console.log('⚠️ Could not fetch progress from API, using local progress');
        completionPercentage = getCompletionPercentage();
        isCompleted = completionPercentage === 100;
      }
      
      // 4. Check certificate status
      let certStatus;
      try {
        const certResponse = await certificateAPI.getCourseCertificateStatus(id);
        certStatus = certResponse.data.data;
        console.log('📝 Certificate status:', certStatus);
      } catch (error) {
        console.log('⚠️ Could not fetch certificate status, using calculated values');
        const minimumRequired = course?.certificate?.minimumCompletion || 80;
        certStatus = {
          isEligible: completionPercentage >= minimumRequired,
          isCompleted: isCompleted,
          completionPercentage: completionPercentage,
          minimumRequired: minimumRequired,
          certificateEnabled: certificateEnabled,
          isEnrolled: isEnrolled
        };
      }
      
      console.log('📊 Final requirements check:', {
        enrolled: isEnrolled,
        certificateEnabled: certificateEnabled,
        completionPercentage: completionPercentage,
        isCompleted: isCompleted,
        isEligible: certStatus.isEligible,
        minimumRequired: certStatus.minimumRequired
      });
      
      if (!isCompleted) {
        return {
          success: false,
          message: `Course not completed. Current progress: ${completionPercentage}%`,
          completionPercentage: completionPercentage,
          canContinue: true
        };
      }
      
      if (!certStatus.isEligible) {
        return {
          success: false,
          message: `Minimum ${certStatus.minimumRequired}% completion required. Current: ${completionPercentage}%`,
          completionPercentage: completionPercentage,
          minimumRequired: certStatus.minimumRequired,
          canContinue: true
        };
      }
      
      return {
        success: true,
        message: 'All requirements met!',
        data: {
          progress: { completionPercentage, isCompleted },
          certStatus: certStatus
        }
      };
      
    } catch (error) {
      console.error('❌ Pre-check failed:', error);
      return {
        success: false,
        message: 'Failed to check requirements. Please try again.',
        error: error.message
      };
    } finally {
      setCheckingRequirements(false);
    }
  };

  const handleGenerateCertificate = async () => {
    console.log('🎯 Attempting to generate certificate...');
    console.log('📝 Course ID:', id);
    console.log('👤 User ID:', user?._id);
    
    if (!user) {
      toast.error('Please log in to generate certificate');
      return;
    }

    if (!isEnrolled) {
      toast.error('Please enroll in the course to generate certificate');
      return;
    }

    setGeneratingCertificate(true);
    
    try {
      console.log('🔍 Step 1: Checking enrollment and requirements...');
      
      // First run pre-check
      const preCheck = await preCheckCertificateRequirements();
      console.log('🔧 Pre-check result:', preCheck);
      
      if (!preCheck.success) {
        toast.error(preCheck.message);
        return;
      }
      
      console.log('✅ All requirements met, generating certificate...');
      console.log(`📤 Calling certificateAPI.generateCertificate(${id})...`);
      
      // Add a timeout
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout')), 15000)
      );
      
      // Make the API call
      const response = await Promise.race([
        certificateAPI.generateCertificate(id),
        timeoutPromise
      ]);
      
      console.log('✅ Certificate generation response:', response.data);
      
      if (response.data.success) {
        toast.success('🎉 Certificate generated successfully!');
        
        // Refresh certificate status
        await fetchCertificateStatus();
        
        // Show certificate details
        if (response.data.data) {
          const cert = response.data.data;
          console.log('📄 Certificate details:', {
            id: cert._id,
            certificateId: cert.certificateId,
            issuedDate: cert.issuedDate,
            verificationCode: cert.verificationCode
          });
          
          toast.success(`Certificate ID: ${cert.certificateId}`);
        }
      }
      
    } catch (error) {
      console.error('❌ Certificate generation failed:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
        url: error.config?.url,
        method: error.config?.method
      });
      
      let errorMessage = 'Failed to generate certificate. ';
      
      if (error.message === 'Request timeout') {
        errorMessage = 'Request timed out. Please try again.';
      } else if (error.response?.status === 400) {
        errorMessage = error.response.data?.message || 'Cannot generate certificate. Make sure you have completed the course requirements.';
      } else if (error.response?.status === 401) {
        errorMessage = 'Please log in to generate certificate.';
        setTimeout(() => window.location.href = '/login', 2000);
      } else if (error.response?.status === 403) {
        // Specific 403 error messages
        const serverMessage = error.response.data?.message || '';
        if (serverMessage.includes('not enrolled')) {
          errorMessage = 'You are not enrolled in this course.';
        } else if (serverMessage.includes('not completed')) {
          errorMessage = 'Course not completed yet.';
        } else if (serverMessage.includes('minimum')) {
          errorMessage = serverMessage;
        } else if (serverMessage.includes('not enabled')) {
          errorMessage = 'Certificate is not enabled for this course.';
        } else {
          errorMessage = 'You do not have permission to generate a certificate.';
        }
      } else if (error.response?.status === 404) {
        errorMessage = 'Certificate endpoint not found.';
      } else if (error.response?.status === 500) {
        errorMessage = 'Server error. Please try again later.';
      } else if (!error.response) {
        errorMessage = 'Network error. Please check your connection.';
      }
      
      toast.error(errorMessage);
      
    } finally {
      setGeneratingCertificate(false);
    }
  };

  // Debug functions
  const testCertificateAPI = async () => {
    try {
      console.log('🧪 Testing certificate API...');
      
      // Test 1: Public test endpoint
      const testResponse = await certificateAPI.test();
      console.log('✅ Certificate test endpoint:', testResponse.data);
      
      // Test 2: Auth check
      try {
        const authResponse = await certificateAPI.authCheck();
        console.log('✅ Auth check:', authResponse.data);
      } catch (authError) {
        console.log('❌ Auth check failed:', authError.message);
      }
      
      // Test 3: Certificate status
      const statusResponse = await certificateAPI.getCourseCertificateStatus(id);
      console.log('✅ Certificate status:', statusResponse.data);
      
      alert('Certificate API tests completed. Check console for details.');
    } catch (error) {
      console.error('❌ Certificate API test failed:', error);
      alert(`Certificate API test failed: ${error.message}`);
    }
  };

  const testProgressAPI = async () => {
    try {
      console.log('🧪 Testing progress API...');
      const response = await progressAPI.testProgressEndpoint(id);
      console.log('✅ Progress API test:', response.data);
      alert('Progress API test completed. Check console for details.');
    } catch (error) {
      console.error('❌ Progress API test failed:', error);
      alert(`Progress API test failed: ${error.message}`);
    }
  };

  const testMarkLectureComplete = async (lectureId) => {
    try {
      console.log('🧪 Testing mark lecture complete for:', lectureId);
      const response = await progressAPI.markLectureComplete(id, lectureId);
      console.log('✅ Test mark lecture complete:', response.data);
      alert('Test successful! Check console for details.');
      await fetchLectureProgress();
    } catch (error) {
      console.error('❌ Test failed:', error);
      alert(`Test failed: ${error.message}`);
    }
  };

  const checkEnrollmentDebug = async () => {
    try {
      console.log('🔍 Debugging enrollment for course:', id);
      
      let enrollmentData = null;
      try {
        enrollmentData = await certificateAPI.debugEnrollment(id);
        console.log('📋 Enrollment debug info:', enrollmentData?.data);
      } catch (enrollmentError) {
        console.log('⚠️ Enrollment debug endpoint not available');
      }
      
      let progressData = null;
      try {
        const progressCheck = await progressAPI.getProgress(id);
        progressData = progressCheck.data;
        console.log('📊 Progress info:', progressData);
      } catch (progressError) {
        console.log('⚠️ Progress endpoint not available');
      }
      
      let certStatusData = null;
      try {
        const certStatus = await certificateAPI.getCourseCertificateStatus(id);
        certStatusData = certStatus.data;
        console.log('📝 Certificate status:', certStatusData);
      } catch (certError) {
        console.log('⚠️ Certificate status endpoint not available');
      }
      
      return {
        isEnrolled: enrollmentData?.data?.isEnrolled || isEnrolled || false,
        enrollmentData: enrollmentData?.data || { isEnrolled: isEnrolled },
        progressData: progressData?.data,
        certStatusData: certStatusData?.data || certificateStatus
      };
    } catch (error) {
      console.error('❌ Enrollment debug failed:', error);
      return {
        isEnrolled: isEnrolled || false,
        error: error.message
      };
    }
  };

  const formatDuration = (minutes) => {
    if (!minutes) return '0m';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(price || 0);
  };

  const getInstructor = () => {
    return course?.instructor || { name: 'Unknown Instructor', avatar: '' };
  };

  const getStudentsEnrolled = () => {
    return course?.studentsEnrolled || course?.enrolledStudents?.length || 0;
  };

  const getTotalDuration = () => {
    return course?.totalDuration || 0;
  };

  const getTotalLectures = () => {
    return course?.totalLectures || lectures.length || 0;
  };

  const getCompletionPercentage = () => {
    if (!lectures.length) return 0;
    const completedCount = Object.values(lectureProgress).filter(Boolean).length;
    return Math.round((completedCount / lectures.length) * 100);
  };

  const getDisplayCompletionPercentage = () => {
    return certificateStatus?.completionPercentage || getCompletionPercentage();
  };

  const getDisplayIsEligible = () => {
    return certificateStatus?.isEligible || getCompletionPercentage() >= 80;
  };

  const toggleDebugMode = () => {
    setDebugMode(!debugMode);
    console.log(`🔧 Debug mode: ${!debugMode ? 'ON' : 'OFF'}`);
  };

  const runEnrollmentDebug = async () => {
    const debugInfo = await checkEnrollmentDebug();
    console.log('🔍 Full debug info:', debugInfo);
    alert(`Enrollment Debug:\nEnrolled: ${debugInfo.isEnrolled}\nCheck console for details.`);
  };

  if (loading || checkingEnrollment) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Course not found</h2>
          <p className="text-gray-600 mb-4">The course you're looking for doesn't exist.</p>
          <Link to="/courses">
            <Button>Browse Courses</Button>
          </Link>
        </div>
      </div>
    );
  }

  const instructor = getInstructor();
  const completionPercentage = getDisplayCompletionPercentage();
  const isEligibleForCertificate = getDisplayIsEligible();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Debug Toggle Button */}
      <button 
        onClick={toggleDebugMode}
        className="fixed top-4 right-4 z-50 p-2 bg-gray-800 text-white rounded-full hover:bg-gray-700"
        title="Toggle Debug Mode"
      >
        <AlertCircle className="h-5 w-5" />
      </button>

      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Link to="/courses" className="inline-flex items-center text-primary-600 hover:text-primary-700 mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Courses
          </Link>
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{course.title || 'Untitled Course'}</h1>
              <p className="text-xl text-gray-600 mb-4">{course.subTitle || ''}</p>
              
              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-4">
                <div className="flex items-center">
                  <Star className="h-4 w-4 text-yellow-400 fill-current mr-1" />
                  <span>{course.rating || 4.5} rating</span>
                </div>
                <div className="flex items-center">
                  <Users className="h-4 w-4 mr-1" />
                  <span>{getStudentsEnrolled()} students</span>
                </div>
                <div className="flex items-center">
                  <Clock className="h-4 w-4 mr-1" />
                  <span>{formatDuration(getTotalDuration())}</span>
                </div>
                <div className="flex items-center">
                  <BookOpen className="h-4 w-4 mr-1" />
                  <span>{getTotalLectures()} lectures</span>
                </div>
                {isEnrolled && (
                  <div className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-500 mr-1" />
                    <span>{completionPercentage}% completed</span>
                  </div>
                )}
                {debugMode && (
                  <div className="flex items-center">
                    <span className="bg-red-100 text-red-800 px-2 py-1 rounded text-xs">
                      Debug Mode
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center">
                {instructor.avatar ? (
                  <img
                    src={instructor.avatar}
                    alt={instructor.name}
                    className="w-10 h-10 rounded-full mr-3"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center mr-3">
                    <User className="h-5 w-5 text-gray-600" />
                  </div>
                )}
                <div>
                  <p className="font-medium text-gray-900">Created by {instructor.name}</p>
                  <p className="text-sm text-gray-600">Instructor</p>
                </div>
              </div>
            </div>

            {/* Enrollment Card */}
            <Card className="p-6 h-fit sticky top-6">
              <div className="text-center mb-4">
                <div className="text-3xl font-bold text-gray-900 mb-2">
                  {course.price === 0 ? 'Free' : formatPrice(course.price)}
                </div>
                {course.price > 0 && (
                  <div className="text-sm text-gray-600">One-time payment</div>
                )}
              </div>

              {isEnrolled ? (
                <div className="space-y-3">
                  <Link to={`/course/${course._id}/learn`} className="block w-full">
                    <Button className="w-full">
                      <Play className="h-4 w-4 mr-2" />
                      Continue Learning
                    </Button>
                  </Link>
                  <p className="text-sm text-green-600 text-center">
                    ✅ You are enrolled in this course
                  </p>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-green-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${completionPercentage}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-600 text-center">
                    {completionPercentage}% completed ({Object.values(lectureProgress).filter(Boolean).length}/{lectures.length} lectures)
                  </p>
                </div>
              ) : user ? (
                <RazorpayButton 
                  course={course} 
                  onSuccess={handleEnrollmentSuccess}
                />
              ) : (
                <Link to="/login" className="block w-full">
                  <Button className="w-full">
                    Enroll Now
                  </Button>
                </Link>
              )}

              <div className="mt-4 text-center text-sm text-gray-600">
                30-day money-back guarantee
              </div>

              <div className="mt-6 space-y-3">
                <div className="flex items-center text-sm">
                  <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                  <span>Full lifetime access</span>
                </div>
                <div className="flex items-center text-sm">
                  <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                  <span>Certificate of completion</span>
                </div>
                <div className="flex items-center text-sm">
                  <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                  <span>Access on mobile and TV</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            {/* Tabs */}
            <div className="border-b border-gray-200 mb-6">
              <nav className="-mb-px flex space-x-8">
                {['overview', 'curriculum', 'instructor'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`py-4 px-1 border-b-2 font-medium text-sm capitalize ${
                      activeTab === tab
                        ? 'border-primary-500 text-primary-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </nav>
            </div>

            {/* Tab Content */}
            {activeTab === 'overview' && (
              <Card className="p-6">
                <h3 className="text-xl font-semibold text-gray-900 mb-4">About This Course</h3>
                <div className="prose max-w-none text-gray-600">
                  <p>{course.description || 'No description available.'}</p>
                  
                  <h4 className="font-semibold text-gray-900 mt-6 mb-3">What You'll Learn</h4>
                  <ul className="space-y-2">
                    <li className="flex items-start">
                      <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                      <span>Master fundamental concepts and advanced techniques</span>
                    </li>
                    <li className="flex items-start">
                      <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                      <span>Build real-world projects and applications</span>
                    </li>
                    <li className="flex items-start">
                      <CheckCircle className="h-5 w-5 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                      <span>Prepare for technical interviews and career advancement</span>
                    </li>
                  </ul>

                  <h4 className="font-semibold text-gray-900 mt-6 mb-3">Requirements</h4>
                  <ul className="space-y-2">
                    <li className="flex items-start">
                      <FileText className="h-5 w-5 text-gray-400 mr-2 mt-0.5 flex-shrink-0" />
                      <span>Basic computer skills</span>
                    </li>
                    <li className="flex items-start">
                      <FileText className="h-5 w-5 text-gray-400 mr-2 mt-0.5 flex-shrink-0" />
                      <span>No prior programming experience required</span>
                    </li>
                  </ul>
                </div>
              </Card>
            )}

            {activeTab === 'curriculum' && (
              <Card className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-semibold text-gray-900">Course Content</h3>
                  <div className="text-sm text-gray-600">
                    {lectures.length} lectures • {formatDuration(getTotalDuration())}
                    {isEnrolled && (
                      <span className="ml-2 text-green-600">
                        • {completionPercentage}% completed
                      </span>
                    )}
                    {debugMode && (
                      <span className="ml-2 text-red-600">
                        • Debug Mode
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  {lectures.length > 0 ? (
                    lectures.map((lecture, index) => {
                      const isCompleted = lectureProgress[lecture._id];
                      const isUpdating = updatingProgress === lecture._id;
                      
                      return (
                        <div
                          key={lecture._id || index}
                          className={`flex items-center justify-between p-4 border rounded-lg transition-colors ${
                            isCompleted 
                              ? 'border-green-200 bg-green-50' 
                              : 'border-gray-200 hover:bg-gray-50'
                          }`}
                        >
                          <div className="flex items-center space-x-4 flex-1">
                            {/* Completion Checkbox */}
                            {isEnrolled && (
                              <div className="flex flex-col items-center">
                                <button
                                  onClick={() => toggleLectureCompletion(lecture._id, isCompleted)}
                                  disabled={isUpdating}
                                  className={`flex-shrink-0 w-6 h-6 rounded border-2 flex items-center justify-center transition-all ${
                                    isCompleted
                                      ? 'bg-green-500 border-green-500 text-white'
                                      : 'border-gray-300 hover:border-green-400'
                                  } ${isUpdating ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                                  title={isCompleted ? "Mark as incomplete" : "Mark as complete"}
                                >
                                  {isUpdating ? (
                                    <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                  ) : isCompleted ? (
                                    <CheckSquare className="h-4 w-4" />
                                  ) : (
                                    <Square className="h-4 w-4 text-transparent" />
                                  )}
                                </button>
                                {debugMode && (
                                  <button
                                    onClick={() => testMarkLectureComplete(lecture._id)}
                                    className="mt-1 text-xs text-blue-600 hover:text-blue-800"
                                    title="Test API call for this lecture"
                                  >
                                    Test
                                  </button>
                                )}
                              </div>
                            )}
                            
                            <div className="w-8 h-8 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0">
                              {index + 1}
                            </div>
                            
                            <div className="flex-1">
                              <h4 className={`font-medium ${
                                isCompleted ? 'text-green-800' : 'text-gray-900'
                              }`}>
                                {lecture.title || 'Untitled Lecture'}
                                {isCompleted && (
                                  <span className="ml-2 text-green-600 text-sm">✓ Completed</span>
                                )}
                                {debugMode && (
                                  <span className="ml-2 text-xs text-gray-500">
                                    ID: {lecture._id?.substring(0, 8)}...
                                  </span>
                                )}
                              </h4>
                              <p className="text-sm text-gray-600">{lecture.description || ''}</p>
                              <div className="flex items-center space-x-2 mt-1">
                                <span className="text-xs text-gray-500">
                                  {formatDuration(lecture.duration)}
                                </span>
                                {lecture.isPreview && (
                                  <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                    Preview
                                  </span>
                                )}
                                {!lecture.videoUrl && (
                                  <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">
                                    No Video
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-4">
                            {isEnrolled ? (
                              <Button 
                                size="small" 
                                onClick={() => handlePlayLecture(lecture)}
                                disabled={!lecture.videoUrl}
                                variant={isCompleted ? "outline" : "primary"}
                              >
                                <Play className="h-3 w-3 mr-1" />
                                {isCompleted ? 'Review' : 'Play'}
                              </Button>
                            ) : (
                              <Button size="small" variant="outline" disabled>
                                <Play className="h-3 w-3 mr-1" />
                                Locked
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-8">
                      <BookOpen className="mx-auto h-12 w-12 text-gray-400" />
                      <h4 className="mt-4 text-lg font-medium text-gray-900">No lectures available</h4>
                      <p className="mt-2 text-gray-600">Course content is being prepared.</p>
                    </div>
                  )}
                </div>
              </Card>
            )}

            {activeTab === 'instructor' && (
              <Card className="p-6">
                <div className="flex items-start space-x-6">
                  {instructor.avatar ? (
                    <img
                      src={instructor.avatar}
                      alt={instructor.name}
                      className="w-20 h-20 rounded-full"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-gray-300 flex items-center justify-center">
                      <User className="h-10 w-10 text-gray-600" />
                    </div>
                  )}
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      {instructor.name}
                    </h3>
                    <p className="text-gray-600 mb-4">Senior Instructor</p>
                    <p className="text-gray-600">
                      {instructor.name} is an experienced professional with years of industry 
                      experience. Passionate about teaching and helping students achieve their goals 
                      through practical, real-world learning experiences.
                    </p>
                  </div>
                </div>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Certificate Status */}
            {isEnrolled && (
              <Card className="p-6 border-2 border-green-200 bg-green-50">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                    <Award className="h-5 w-5 mr-2 text-green-600" />
                    Course Certificate
                  </h3>
                  {certificateStatus?.hasCertificate && (
                    <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">
                      Certificate Issued
                    </span>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Completion Progress:</span>
                    <span className="font-medium">{completionPercentage}%</span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Minimum Required:</span>
                    <span className="font-medium">{certificateStatus?.minimumRequired || 80}%</span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Status:</span>
                    <span className={`font-medium ${
                      isEligibleForCertificate ? 'text-green-600' : 'text-yellow-600'
                    }`}>
                      {isEligibleForCertificate ? 'Eligible' : 'Not Eligible'}
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-green-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${completionPercentage}%` }}
                    />
                  </div>

                  {/* Actions */}
                  <div className="pt-4">
                    {certificateStatus?.hasCertificate ? (
                      <div className="space-y-3">
                        <p className="text-sm text-green-600 flex items-center">
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Congratulations! You've earned a certificate for this course.
                        </p>
                        <div className="flex space-x-3">
                          <Button className="flex-1">
                            <Download className="h-4 w-4 mr-2" />
                            Download
                          </Button>
                          <Button variant="outline" className="flex-1">
                            <Eye className="h-4 w-4 mr-2" />
                            View
                          </Button>
                        </div>
                        {certificateStatus.certificate && (
                          <div className="text-xs text-gray-500 text-center">
                            Issued: {new Date(certificateStatus.certificate.issuedDate).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    ) : isEligibleForCertificate ? (
                      <div className="space-y-3">
                        <Button 
                          onClick={async () => {
                            // Run pre-check first
                            const preCheck = await preCheckCertificateRequirements();
                            if (preCheck.success) {
                              handleGenerateCertificate();
                            } else {
                              toast.error(preCheck.message);
                              if (debugMode) {
                                console.log('❌ Pre-check failed:', preCheck);
                              }
                            }
                          }}
                          loading={generatingCertificate || checkingRequirements}
                          disabled={checkingRequirements}
                          className="w-full"
                        >
                          {checkingRequirements ? (
                            <>
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                              Checking Requirements...
                            </>
                          ) : (
                            <>
                              <Award className="h-4 w-4 mr-2" />
                              Generate Certificate
                            </>
                          )}
                        </Button>
                        
                        {/* Debug info in debug mode */}
                        {debugMode && certificateStatus && (
                          <div className="mt-2 p-3 bg-gray-100 rounded text-xs">
                            <div className="font-semibold mb-1">Certificate Status:</div>
                            <div>Eligible: {certificateStatus.isEligible ? '✅' : '❌'}</div>
                            <div>Completed: {certificateStatus.isCompleted ? '✅' : '❌'}</div>
                            <div>Progress: {certificateStatus.completionPercentage}%</div>
                            <div>Required: {certificateStatus.minimumRequired}%</div>
                            <div>Enrolled: {certificateStatus.isEnrolled ? '✅' : '❌'}</div>
                            <div>Certificate Enabled: {certificateStatus.certificateEnabled ? '✅' : '❌'}</div>
                            <div className="mt-2">
                              <button 
                                onClick={runEnrollmentDebug}
                                className="text-blue-600 hover:text-blue-800"
                              >
                                Run Debug Check
                              </button>
                            </div>
                          </div>
                        )}
                        
                        {/* Debug buttons - only show in debug mode */}
                        {debugMode && (
                          <div className="mt-4 space-y-2">
                            <Button 
                              onClick={testCertificateAPI}
                              variant="outline"
                              size="small"
                              className="w-full"
                            >
                              Test Certificate API
                            </Button>
                            <Button 
                              onClick={testProgressAPI}
                              variant="outline"
                              size="small"
                              className="w-full"
                            >
                              Test Progress API
                            </Button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-sm text-yellow-600 flex items-center">
                          <Clock className="h-4 w-4 mr-2" />
                          Complete {certificateStatus?.minimumRequired || 80}% of the course to earn your certificate.
                        </p>
                        
                        {/* Show current progress breakdown */}
                        <div className="text-xs text-gray-600">
                          <div className="flex justify-between">
                            <span>Completed lectures:</span>
                            <span>{Object.values(lectureProgress).filter(Boolean).length}/{lectures.length}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Current progress:</span>
                            <span>{completionPercentage}%</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            )}

            {/* Course Stats */}
            <Card className="p-6">
              <h3 className="font-semibold text-gray-900 mb-4">This Course Includes</h3>
              <div className="space-y-3">
                <div className="flex items-center text-sm">
                  <Play className="h-4 w-4 text-primary-600 mr-3" />
                  <span>{formatDuration(getTotalDuration())} on-demand video</span>
                </div>
                <div className="flex items-center text-sm">
                  <FileText className="h-4 w-4 text-primary-600 mr-3" />
                  <span>{getTotalLectures()} lectures</span>
                </div>
                <div className="flex items-center text-sm">
                  <BarChart3 className="h-4 w-4 text-primary-600 mr-3" />
                  <span>Full lifetime access</span>
                </div>
                <div className="flex items-center text-sm">
                  <BookOpen className="h-4 w-4 text-primary-600 mr-3" />
                  <span>Certificate of completion</span>
                </div>
              </div>
            </Card>

            {/* Course Features */}
            <Card className="p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Course Features</h3>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Level</span>
                  <span className="font-medium text-gray-900">{course.level || 'Not specified'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Category</span>
                  <span className="font-medium text-gray-900">{course.category || 'Not specified'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Last Updated</span>
                  <span className="font-medium text-gray-900">Recently</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Video Modal */}
      {showVideoModal && selectedLecture && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b">
              <h3 className="text-lg font-semibold text-gray-900">
                {selectedLecture.title}
              </h3>
              <button
                onClick={() => {
                  setShowVideoModal(false);
                  setSelectedLecture(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4">
              <VideoPlayer 
                src={selectedLecture.videoUrl} 
                title={selectedLecture.title}
                className="h-96"
              />
              <div className="mt-4">
                <p className="text-gray-600">{selectedLecture.description}</p>
                <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                  <span>Duration: {formatDuration(selectedLecture.duration)}</span>
                  {selectedLecture.isPreview && (
                    <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs">
                      Preview Lecture
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CourseDetail;