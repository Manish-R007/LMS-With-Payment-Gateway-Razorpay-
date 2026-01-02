import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Play, Users, Award, Clock, ArrowRight, Star, CheckCircle } from 'lucide-react';
import Button from '../components/UI/Button';

const Home = () => {
  const { user } = useAuth();

  const features = [
    {
      icon: <Play className="h-8 w-8" />,
      title: 'Interactive Learning',
      description: 'Engage with high-quality video lectures and interactive content'
    },
    {
      icon: <Users className="h-8 w-8" />,
      title: 'Expert Instructors',
      description: 'Learn from industry professionals with real-world experience'
    },
    {
      icon: <Award className="h-8 w-8" />,
      title: 'Certification',
      description: 'Earn recognized certificates upon course completion'
    },
    {
      icon: <Clock className="h-8 w-8" />,
      title: 'Self-Paced',
      description: 'Learn at your own pace with lifetime access to courses'
    }
  ];

  const stats = [
    { number: '10K+', label: 'Students Enrolled' },
    { number: '500+', label: 'Courses Available' },
    { number: '50+', label: 'Expert Instructors' },
    { number: '95%', label: 'Completion Rate' }
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-50 to-blue-100 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
              Learn Without
              <span className="text-primary-600"> Limits</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              Advance your career with our comprehensive online courses. Learn from industry experts and join thousands of successful students.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {user ? (
                <Link to="/courses" className="inline-flex">
                  <Button size="large">
                    Browse Courses <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/register" className="inline-flex">
                    <Button size="large">
                      Start Learning Free
                    </Button>
                  </Link>
                  <Link to="/courses" className="inline-flex">
                    <Button variant="outline" size="large">
                      Explore Courses
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-primary-600 mb-2">
                  {stat.number}
                </div>
                <div className="text-gray-600 font-medium">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Why Choose LearnHub?
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              We provide the best learning experience with cutting-edge features
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="card p-6 text-center">
                <div className="text-primary-600 mb-4 flex justify-center">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-primary-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Ready to Start Learning?
          </h2>
          <p className="text-xl text-primary-100 mb-8">
            Join thousands of students advancing their careers with our courses
          </p>
          {!user && (
            <Link to="/register">
              <Button 
                variant="secondary" 
                size="large"
                className="bg-white text-primary-600 hover:bg-gray-100"
              >
                Get Started Today <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          )}
        </div>
      </section>
    </div>
  );
};

export default Home;