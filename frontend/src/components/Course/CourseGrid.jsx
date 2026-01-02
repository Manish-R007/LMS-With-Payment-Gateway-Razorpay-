import React from 'react';
import CourseCard from './CourseCard';

const CourseGrid = ({ courses, loading }) => {
  // Ensure courses is always an array, even if the prop is undefined, null, or not an array
  const safeCourses = Array.isArray(courses) ? courses : [];

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="card animate-pulse">
            <div className="h-48 bg-gray-300 rounded-t-xl"></div>
            <div className="p-4 space-y-3">
              <div className="h-4 bg-gray-300 rounded w-3/4"></div>
              <div className="h-3 bg-gray-300 rounded w-full"></div>
              <div className="h-3 bg-gray-300 rounded w-2/3"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!safeCourses || safeCourses.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-500 text-lg">No courses found</div>
        <div className="text-gray-400 mt-2">Check back later for new courses</div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {safeCourses.map((course) => (
        <CourseCard key={course._id || course.id || Math.random()} course={course} />
      ))}
    </div>
  );
};

export default CourseGrid;