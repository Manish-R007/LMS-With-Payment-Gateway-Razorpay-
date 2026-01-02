// Make sure you have proper mock data structure
export const mockCourses = [
  {
    _id: '1',
    title: 'React Fundamentals',
    subTitle: 'Learn React from scratch with modern practices',
    description: 'Complete React course covering hooks, context, and modern React patterns',
    category: 'Web Development',
    level: 'Beginner',
    price: 2999,
    thumbnail: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=400',
    totalDuration: 360,
    totalLectures: 12,
    instructor: { 
      _id: 'instructor1',
      name: 'John Doe', 
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100' 
    },
    isPublished: true,
    enrolledStudents: [],
    lectures: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  // Add more mock courses as needed
];

export const mockLectures = {
  '1': [
    {
      _id: '1-1',
      title: 'Introduction to React',
      description: 'Get started with React basics',
      duration: 25,
      order: 1,
      isPreview: true,
      videoUrl: 'https://example.com/video1.mp4'
    },
    {
      _id: '1-2',
      title: 'JSX and Components',
      description: 'Learn JSX syntax and component creation',
      duration: 35,
      order: 2,
      isPreview: false,
      videoUrl: 'https://example.com/video2.mp4'
    }
  ]
};