import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { User, Mail, Calendar, BookOpen, Edit3, Save, X, Camera } from 'lucide-react';
import Card from '../components/UI/Card';
import Button from '../components/UI/Button';
import { getAvatarUrl, handleImageError } from '../utils/avatarHelper';

const Profile = () => {
  const { user, updateProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    bio: user?.bio || ''
  });

  React.useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        bio: user.bio || ''
      });
    }
  }, [user]);

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        return;
      }

      // Validate file size (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size should be less than 5MB');
        return;
      }

      setAvatarFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setAvatarPreview(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      let payload = formData;
      
      // If there's a new avatar, use FormData
      if (avatarFile) {
        const formDataObj = new FormData();
        formDataObj.append('name', formData.name);
        formDataObj.append('email', formData.email);
        formDataObj.append('bio', formData.bio);
        formDataObj.append('avatar', avatarFile);
        payload = formDataObj;
      }

      await updateProfile(payload);
      setIsEditing(false);
      setAvatarFile(null);
      setAvatarPreview(null);
    } catch (error) {
      console.error('Profile update error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      name: user?.name || '',
      email: user?.email || '',
      bio: user?.bio || ''
    });
    setAvatarFile(null);
    setAvatarPreview(null);
    setIsEditing(false);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch (error) {
      return 'Invalid date';
    }
  };

  const getCurrentAvatar = () => {
    if (avatarPreview) {
      return avatarPreview;
    }
    return getAvatarUrl(user);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Profile</h1>
            <p className="text-gray-600 mt-2">Manage your account settings and preferences</p>
          </div>
          {!isEditing ? (
            <Button onClick={() => setIsEditing(true)}>
              <Edit3 className="h-4 w-4 mr-2" />
              Edit Profile
            </Button>
          ) : (
            <div className="flex space-x-2">
              <Button variant="outline" onClick={handleCancel} disabled={loading}>
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
              <Button 
                onClick={handleSubmit} 
                loading={loading}
                disabled={loading}
              >
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Profile Info */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Personal Information</h2>
              
              <div className="space-y-6">
                {/* Avatar Section */}
                <div className="flex items-center space-x-4">
                  <div className="relative">
                    <img
                      src={getCurrentAvatar()}
                      alt={user.name}
                      className="w-20 h-20 rounded-full object-cover"
                      onError={(e) => handleImageError(e, user)}
                    />
                    {isEditing && (
                      <div className="absolute bottom-0 right-0">
                        <input
                          type="file"
                          id="avatar-upload"
                          accept="image/*"
                          onChange={handleAvatarChange}
                          className="hidden"
                        />
                        <label
                          htmlFor="avatar-upload"
                          className="bg-primary-600 text-white p-2 rounded-full cursor-pointer hover:bg-primary-700 transition-colors flex items-center justify-center"
                        >
                          <Camera className="h-4 w-4" />
                        </label>
                      </div>
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-medium text-gray-900">{user.name}</h3>
                    <p className="text-gray-600 capitalize">{user.role}</p>
                    {isEditing && avatarFile && (
                      <p className="text-sm text-green-600 mt-1">
                        New avatar selected
                      </p>
                    )}
                  </div>
                </div>

                {/* Form Fields */}
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Full Name *
                      </label>
                      {isEditing ? (
                        <input
                          type="text"
                          name="name"
                          value={formData.name}
                          onChange={handleChange}
                          className="input-field"
                          placeholder="Enter your full name"
                          required
                          minLength={2}
                          maxLength={50}
                        />
                      ) : (
                        <p className="text-gray-900 py-2">{user.name}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Email Address *
                      </label>
                      {isEditing ? (
                        <input
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleChange}
                          className="input-field"
                          placeholder="Enter your email"
                          required
                        />
                      ) : (
                        <p className="text-gray-900 py-2">{user.email}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Bio
                    </label>
                    {isEditing ? (
                      <textarea
                        name="bio"
                        value={formData.bio}
                        onChange={handleChange}
                        rows={4}
                        className="input-field"
                        placeholder="Tell us about yourself..."
                        maxLength={500}
                      />
                    ) : (
                      <p className="text-gray-900 py-2">{user.bio || 'No bio provided'}</p>
                    )}
                    {isEditing && (
                      <p className="text-sm text-gray-500 mt-1">
                        {formData.bio.length}/500 characters
                      </p>
                    )}
                  </div>
                </form>
              </div>
            </Card>

            {/* Enrolled Courses */}
            <Card className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Enrolled Courses</h2>
              {user.enrolledCourses && user.enrolledCourses.length > 0 ? (
                <div className="space-y-4">
                  {user.enrolledCourses.slice(0, 5).map((enrollment, index) => (
                    <div key={enrollment._id || index} className="flex items-center space-x-4 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                      <img
                        src={enrollment.course?.thumbnail || 'https://via.placeholder.com/100'}
                        alt={enrollment.course?.title || 'Course'}
                        className="w-12 h-12 object-cover rounded-lg"
                        onError={(e) => {
                          e.target.src = 'https://via.placeholder.com/100';
                        }}
                      />
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">
                          {enrollment.course?.title || 'Unknown Course'}
                        </h4>
                        <p className="text-sm text-gray-600">
                          Enrolled on {formatDate(enrollment.enrolledAt)}
                        </p>
                      </div>
                      <Button size="small" variant="outline">
                        Continue
                      </Button>
                    </div>
                  ))}
                  {user.enrolledCourses.length > 5 && (
                    <div className="text-center">
                      <Button variant="outline">
                        View All Courses ({user.enrolledCourses.length})
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <BookOpen className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-4 text-lg font-medium text-gray-900">No courses enrolled</h3>
                  <p className="mt-2 text-gray-600">Start learning by enrolling in a course.</p>
                </div>
              )}
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Account Info */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Account Information</h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <User className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Member since</p>
                    <p className="text-sm text-gray-600">{formatDate(user.createdAt)}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <Calendar className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Last active</p>
                    <p className="text-sm text-gray-600">{formatDate(user.lastActive)}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <BookOpen className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Courses enrolled</p>
                    <p className="text-sm text-gray-600">{user.enrolledCourses?.length || 0}</p>
                  </div>
                </div>
              </div>
            </Card>

            {/* Quick Actions */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-2">
                <Button variant="outline" className="w-full justify-start">
                  Change Password
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  Notification Settings
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  Privacy Settings
                </Button>
              </div>
            </Card>

            {/* Edit Tips */}
            {isEditing && (
              <Card className="p-6 border-blue-200 bg-blue-50">
                <h3 className="text-lg font-semibold text-blue-900 mb-2">Edit Tips</h3>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• Name must be 2-50 characters</li>
                  <li>• Use a valid email address</li>
                  <li>• Bio can be up to 500 characters</li>
                  <li>• Avatar images should be under 5MB</li>
                </ul>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;