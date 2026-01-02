import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { courseAPI } from '../../services/api';
import { ArrowLeft, Plus, Play, Edit, Eye, EyeOff, Upload, Save, X, Video, AlertCircle, Trash2 } from 'lucide-react';
import Card from '../../components/UI/Card';
import Button from '../../components/UI/Button';
import VideoPlayer from '../../components/video/VideoPlayer';
import toast from 'react-hot-toast';

const ManageCourse = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lectures, setLectures] = useState([]);
  const [showAddLecture, setShowAddLecture] = useState(false);
  const [showEditLecture, setShowEditLecture] = useState(false);
  const [showVideoPreview, setShowVideoPreview] = useState(false);
  const [selectedLecture, setSelectedLecture] = useState(null);
  const [lectureLoading, setLectureLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [deleteLoading, setDeleteLoading] = useState(null);
  const [lectureForm, setLectureForm] = useState({
    title: '',
    description: '',
    duration: '',
    isPreview: false,
    order: 1
  });

  useEffect(() => {
    fetchCourse();
  }, [id]);

  const fetchCourse = async () => {
    try {
      console.log('📚 Fetching course for management:', id);
      
      // Use the instructor-specific endpoint that can access draft courses
      const response = await courseAPI.getCourseForInstructor(id);
      
      console.log('📚 Full course response:', response);
      console.log('📚 Course data:', response.data.data);
      console.log('📚 Lectures data:', response.data.data.lectures);
      
      // Check lecture video URLs
      if (response.data.data.lectures && response.data.data.lectures.length > 0) {
        response.data.data.lectures.forEach((lecture, index) => {
          console.log(`📚 Lecture ${index} videoUrl:`, lecture.videoUrl);
        });
      }
      
      setCourse(response.data.data);
      setLectures(response.data.data.lectures || []);
    } catch (error) {
      console.error('Error fetching course:', error);
      if (error.response?.status === 404) {
        toast.error('Course not found. You may not have permission to access this course.');
      } else {
        toast.error('Failed to load course');
      }
      navigate('/instructor/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handlePublishCourse = async () => {
    try {
      await courseAPI.publish(id);
      toast.success('Course published successfully!');
      fetchCourse(); // Refresh course data
    } catch (error) {
      console.error('Error publishing course:', error);
      const errorMessage = error.response?.data?.message || 'Failed to publish course';
      toast.error(errorMessage);
    }
  };

  const handleAddLecture = async (e) => {
    e.preventDefault();
    setLectureLoading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      Object.keys(lectureForm).forEach(key => {
        formData.append(key, lectureForm[key]);
      });

      // Add video file if selected
      const videoFile = e.target.video?.files[0];
      if (videoFile) {
        formData.append('video', videoFile);
        console.log('📹 Video file selected:', videoFile.name, videoFile.size);
      } else {
        toast.error('Please select a video file');
        setLectureLoading(false);
        return;
      }

      console.log('🔄 Adding lecture with form data');
      await courseAPI.addLecture(id, formData, (progress) => {
        setUploadProgress(progress);
      });
      
      toast.success('Lecture added successfully!');
      setShowAddLecture(false);
      setLectureForm({
        title: '',
        description: '',
        duration: '',
        isPreview: false,
        order: lectures.length + 1
      });
      setUploadProgress(0);
      fetchCourse(); // Refresh course data
    } catch (error) {
      console.error('Error adding lecture:', error);
      if (error.code === 'ECONNABORTED') {
        toast.error('Upload timeout. Please try with a smaller video.');
      } else if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error('Failed to add lecture');
      }
    } finally {
      setLectureLoading(false);
      setUploadProgress(0);
    }
  };

  const handleEditLecture = (lecture) => {
    setSelectedLecture(lecture);
    setLectureForm({
      title: lecture.title,
      description: lecture.description || '',
      duration: lecture.duration || '',
      isPreview: lecture.isPreview || false,
      order: lecture.order || lectures.length + 1
    });
    setShowEditLecture(true);
  };

  const handleUpdateLecture = async (e) => {
    e.preventDefault();
    setLectureLoading(true);

    try {
      const formData = new FormData();
      Object.keys(lectureForm).forEach(key => {
        formData.append(key, lectureForm[key]);
      });

      // Add video file if selected (optional for update)
      const videoFile = e.target.video?.files[0];
      if (videoFile) {
        formData.append('video', videoFile);
        console.log('📹 New video file selected:', videoFile.name, videoFile.size);
      }

      console.log('🔄 Updating lecture:', selectedLecture._id);
      // You'll need to add an updateLecture method to your courseAPI
      await courseAPI.updateLecture(id, selectedLecture._id, formData);
      
      toast.success('Lecture updated successfully!');
      setShowEditLecture(false);
      setSelectedLecture(null);
      setLectureForm({
        title: '',
        description: '',
        duration: '',
        isPreview: false,
        order: 1
      });
      fetchCourse(); // Refresh course data
    } catch (error) {
      console.error('Error updating lecture:', error);
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error('Failed to update lecture');
      }
    } finally {
      setLectureLoading(false);
    }
  };

  const handleDeleteLecture = async (lectureId) => {
    if (!window.confirm('Are you sure you want to delete this lecture? This action cannot be undone.')) {
      return;
    }

    setDeleteLoading(lectureId);

    try {
      console.log('🗑️ Deleting lecture:', lectureId);
      // You'll need to add a deleteLecture method to your courseAPI
      await courseAPI.deleteLecture(id, lectureId);
      
      toast.success('Lecture deleted successfully!');
      fetchCourse(); // Refresh course data
    } catch (error) {
      console.error('Error deleting lecture:', error);
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error('Failed to delete lecture');
      }
    } finally {
      setDeleteLoading(null);
    }
  };

const handlePreviewVideo = (lecture) => {
  console.log('🎬 Previewing lecture:', lecture);
  console.log('🎬 Video URL:', lecture.videoUrl);
  console.log('🎬 Video URL type:', typeof lecture.videoUrl);
  
  // Check if videoUrl is a valid URL
  if (!lecture.videoUrl) {
    toast.error('This lecture does not have a video file yet.');
    return;
  }
  
  // Test if it's a complete URL or just a path
  if (!lecture.videoUrl.startsWith('http')) {
    console.log('⚠️ Video URL is not a complete URL, it might be a path');
    // If it's just a path, construct the full URL
    const fullVideoUrl = `${window.location.origin}${lecture.videoUrl}`;
    console.log('🔧 Constructed full URL:', fullVideoUrl);
    
    // Create a temporary lecture object with the full URL
    const lectureWithFullUrl = {
      ...lecture,
      videoUrl: fullVideoUrl
    };
    setSelectedLecture(lectureWithFullUrl);
  } else {
    setSelectedLecture(lecture);
  }
  
  setShowVideoPreview(true);
};

  const formatDuration = (minutes) => {
    if (!minutes) return '0m';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  // Reset form when modal closes
  const resetLectureForm = () => {
    setLectureForm({
      title: '',
      description: '',
      duration: '',
      isPreview: false,
      order: lectures.length + 1
    });
    setSelectedLecture(null);
    setUploadProgress(0);
  };

  if (loading) {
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
          <p className="text-gray-600 mb-4">The course you're looking for doesn't exist or you don't have permission to access it.</p>
          <Button onClick={() => navigate('/instructor/dashboard')}>
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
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
              <h1 className="text-3xl font-bold text-gray-900">{course.title}</h1>
              <p className="text-gray-600 mt-2">Manage your course content</p>
            </div>
          </div>
          <div className="flex space-x-2">
            {!course.isPublished && (
              <Button onClick={handlePublishCourse}>
                <Play className="h-4 w-4 mr-2" />
                Publish Course
              </Button>
            )}
            <Button variant="outline" onClick={() => setShowAddLecture(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Lecture
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Course Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Course Status */}
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Course Status</h2>
                  <p className="text-gray-600 mt-1">
                    {course.isPublished ? 'Published and available to students' : 'Draft - not visible to students'}
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  course.isPublished 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {course.isPublished ? 'Published' : 'Draft'}
                </span>
              </div>
            </Card>

            {/* Lectures */}
            <Card className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold text-gray-900">Course Lectures</h2>
                <span className="text-sm text-gray-600">
                  {lectures.length} lecture{lectures.length !== 1 ? 's' : ''}
                </span>
              </div>

              {lectures.length === 0 ? (
                <div className="text-center py-8">
                  <Play className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-4 text-lg font-medium text-gray-900">No lectures yet</h3>
                  <p className="mt-2 text-gray-600">Add your first lecture to get started.</p>
                  <Button 
                    onClick={() => setShowAddLecture(true)}
                    className="mt-4"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add First Lecture
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {lectures.map((lecture, index) => (
                    <div
                      key={lecture._id}
                      className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center space-x-4">
                        <div className="w-8 h-8 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center text-sm font-medium">
                          {index + 1}
                        </div>
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900">{lecture.title}</h4>
                          <p className="text-sm text-gray-600">{lecture.description}</p>
                          <div className="flex items-center space-x-4 mt-1">
                            <span className="text-sm text-gray-500">
                              {formatDuration(lecture.duration)}
                            </span>
                            {lecture.isPreview && (
                              <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                Preview
                              </span>
                            )}
                            {!lecture.videoUrl && (
                              <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded flex items-center">
                                <AlertCircle className="h-3 w-3 mr-1" />
                                No Video
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <Button 
                          variant="outline" 
                          size="small"
                          onClick={() => handlePreviewVideo(lecture)}
                          disabled={!lecture.videoUrl}
                        >
                          <Video className="h-3 w-3 mr-1" />
                          {lecture.videoUrl ? 'Preview' : 'No Video'}
                        </Button>
                        <Button 
                          variant="outline" 
                          size="small"
                          onClick={() => handleEditLecture(lecture)}
                        >
                          <Edit className="h-3 w-3 mr-1" />
                          Edit
                        </Button>
                        <Button 
                          variant="outline" 
                          size="small"
                          onClick={() => handleDeleteLecture(lecture._id)}
                          loading={deleteLoading === lecture._id}
                          className="text-red-600 border-red-200 hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3 mr-1" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Course Info */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Course Information</h3>
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium text-gray-600">Category</p>
                  <p className="text-gray-900">{course.category}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Level</p>
                  <p className="text-gray-900">{course.level}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Price</p>
                  <p className="text-gray-900">
                    {new Intl.NumberFormat('en-IN', {
                      style: 'currency',
                      currency: 'INR'
                    }).format(course.price)}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Students</p>
                  <p className="text-gray-900">{course.enrolledStudents?.length || 0}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Duration</p>
                  <p className="text-gray-900">{formatDuration(course.totalDuration)}</p>
                </div>
              </div>
            </Card>

            {/* Quick Actions */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-2">
                <Button variant="outline" className="w-full justify-start">
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Course Details
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <Eye className="h-4 w-4 mr-2" />
                  Preview Course
                </Button>
                {course.isPublished && (
                  <Button variant="outline" className="w-full justify-start">
                    <EyeOff className="h-4 w-4 mr-2" />
                    Unpublish
                  </Button>
                )}
              </div>
            </Card>
          </div>
        </div>

        {/* Add Lecture Modal */}
        {showAddLecture && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">Add New Lecture</h2>
                  <button
                    onClick={() => {
                      setShowAddLecture(false);
                      resetLectureForm();
                    }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <form onSubmit={handleAddLecture} className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Lecture Title *
                    </label>
                    <input
                      type="text"
                      value={lectureForm.title}
                      onChange={(e) => setLectureForm(prev => ({ ...prev, title: e.target.value }))}
                      className="input-field"
                      placeholder="Enter lecture title"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description
                    </label>
                    <textarea
                      value={lectureForm.description}
                      onChange={(e) => setLectureForm(prev => ({ ...prev, description: e.target.value }))}
                      rows={3}
                      className="input-field"
                      placeholder="Describe what this lecture covers"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Duration (minutes) *
                      </label>
                      <input
                        type="number"
                        value={lectureForm.duration}
                        onChange={(e) => setLectureForm(prev => ({ ...prev, duration: e.target.value }))}
                        className="input-field"
                        placeholder="e.g., 30"
                        min="1"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Order
                      </label>
                      <input
                        type="number"
                        value={lectureForm.order}
                        onChange={(e) => setLectureForm(prev => ({ ...prev, order: parseInt(e.target.value) }))}
                        className="input-field"
                        min="1"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Video File *
                    </label>
                    <input
                      type="file"
                      name="video"
                      accept="video/*"
                      className="input-field"
                      required
                    />
                    <p className="text-sm text-gray-500 mt-1">
                      Supported formats: MP4, MOV, AVI. Max size: 50MB
                    </p>
                  </div>

                  {/* Upload Progress */}
                  {uploadProgress > 0 && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Uploading...</span>
                        <span>{uploadProgress}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="isPreview"
                      checked={lectureForm.isPreview}
                      onChange={(e) => setLectureForm(prev => ({ ...prev, isPreview: e.target.checked }))}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <label htmlFor="isPreview" className="ml-2 block text-sm text-gray-700">
                      Make this lecture available as preview
                    </label>
                  </div>

                  <div className="flex justify-end space-x-3 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowAddLecture(false);
                        resetLectureForm();
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      loading={lectureLoading}
                      disabled={uploadProgress > 0 && uploadProgress < 100}
                    >
                      <Save className="h-4 w-4 mr-2" />
                      {uploadProgress > 0 ? `Uploading... ${uploadProgress}%` : 'Add Lecture'}
                    </Button>
                  </div>
                </form>
              </div>
            </Card>
          </div>
        )}

        {/* Edit Lecture Modal */}
        {showEditLecture && selectedLecture && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">Edit Lecture</h2>
                  <button
                    onClick={() => {
                      setShowEditLecture(false);
                      resetLectureForm();
                    }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <form onSubmit={handleUpdateLecture} className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Lecture Title *
                    </label>
                    <input
                      type="text"
                      value={lectureForm.title}
                      onChange={(e) => setLectureForm(prev => ({ ...prev, title: e.target.value }))}
                      className="input-field"
                      placeholder="Enter lecture title"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description
                    </label>
                    <textarea
                      value={lectureForm.description}
                      onChange={(e) => setLectureForm(prev => ({ ...prev, description: e.target.value }))}
                      rows={3}
                      className="input-field"
                      placeholder="Describe what this lecture covers"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Duration (minutes) *
                      </label>
                      <input
                        type="number"
                        value={lectureForm.duration}
                        onChange={(e) => setLectureForm(prev => ({ ...prev, duration: e.target.value }))}
                        className="input-field"
                        placeholder="e.g., 30"
                        min="1"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Order
                      </label>
                      <input
                        type="number"
                        value={lectureForm.order}
                        onChange={(e) => setLectureForm(prev => ({ ...prev, order: parseInt(e.target.value) }))}
                        className="input-field"
                        min="1"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Video File (Optional - leave empty to keep current video)
                    </label>
                    <input
                      type="file"
                      name="video"
                      accept="video/*"
                      className="input-field"
                    />
                    <p className="text-sm text-gray-500 mt-1">
                      Current video: {selectedLecture.videoUrl ? 'Uploaded' : 'Not uploaded'}
                    </p>
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="editIsPreview"
                      checked={lectureForm.isPreview}
                      onChange={(e) => setLectureForm(prev => ({ ...prev, isPreview: e.target.checked }))}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <label htmlFor="editIsPreview" className="ml-2 block text-sm text-gray-700">
                      Make this lecture available as preview
                    </label>
                  </div>

                  <div className="flex justify-end space-x-3 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowEditLecture(false);
                        resetLectureForm();
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      loading={lectureLoading}
                    >
                      <Save className="h-4 w-4 mr-2" />
                      Update Lecture
                    </Button>
                  </div>
                </form>
              </div>
            </Card>
          </div>
        )}

        {/* Video Preview Modal */}
        {showVideoPreview && selectedLecture && (
          <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg w-full max-w-4xl">
              <div className="flex justify-between items-center p-4 border-b">
                <h3 className="text-lg font-semibold text-gray-900">
                  Preview: {selectedLecture.title}
                </h3>
                <button
                  onClick={() => setShowVideoPreview(false)}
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
    </div>
  );
};

export default ManageCourse;