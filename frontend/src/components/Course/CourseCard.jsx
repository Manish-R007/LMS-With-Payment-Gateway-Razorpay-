import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Users, Star, Play } from 'lucide-react';
import Card from '../UI/Card';
import Button from '../UI/Button';
import { COURSE_LEVELS } from '../../utils/constants';
import { useNavigate } from 'react-router-dom';
import { paymentAPI } from '../../services/api';

const CourseCard = ({ course }) => {
  const formatDuration = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(price);
  };

  const handlepayment = () => {
    const navigate = useNavigate()
    const courseId = course._id;

    paymentAPI.createOrder(courseId)
  }

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-all duration-300">
      <div className="relative">
        <img
          src={course.thumbnail}
          alt={course.title}
          className="w-full h-48 object-cover"
        />
        <div className="absolute top-3 right-3">
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${COURSE_LEVELS[course.level]}`}>
            {course.level}
          </span>
        </div>
      </div>
      
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2 h-12">
          {course.title}
        </h3>
        <p className="text-gray-600 text-sm mb-3 line-clamp-2 h-10">
          {course.subTitle}
        </p>
        
        <div className="flex items-center text-sm text-gray-600 mb-3">
          <span className="flex items-center mr-4">
            <Clock className="h-4 w-4 mr-1" />
            {formatDuration(course.totalDuration)}
          </span>
          <span className="flex items-center">
            <Users className="h-4 w-4 mr-1" />
            {course.studentsEnrolled}
          </span>
        </div>
        
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center">
            <Star className="h-4 w-4 text-yellow-400 fill-current" />
            <span className="text-sm text-gray-700 ml-1">{course.rating}</span>
          </div>
          <div className="text-lg font-bold text-gray-900">
            {formatPrice(course.price)}
          </div>
        </div>
        
        <div className="flex space-x-2">
          <Link to={`/course/${course._id}`} className="flex-1">
            <Button variant="outline" className="w-full">
              <Play className="h-4 w-4 mr-1" />
              View
            </Button>
          </Link>
          <div className="flex-1">
            <Button className="w-full" onClick = {handlepayment}>
              Enroll
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
};

export default CourseCard;