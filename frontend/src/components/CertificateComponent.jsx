// components/CertificateStatus.js
import React, { useState, useEffect } from 'react';
import { certificateAPI } from '../services/api';
import { Award, Download, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import Button from './UI/Button';
import toast from 'react-hot-toast';

const CertificateStatus = ({ courseId }) => {
    const [status, setStatus] = useState(null);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);

    useEffect(() => {
        fetchCertificateStatus();
    }, [courseId]);

    const fetchCertificateStatus = async () => {
        try {
            const response = await certificateAPI.getCourseCertificateStatus(courseId);
            setStatus(response.data.data);
        } catch (error) {
            console.error('Error fetching certificate status:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleGenerateCertificate = async () => {
        setGenerating(true);
        try {
            await certificateAPI.generateCertificate(courseId);
            toast.success('Certificate generated successfully!');
            fetchCertificateStatus(); // Refresh status
        } catch (error) {
            console.error('Error generating certificate:', error);
            toast.error(error.response?.data?.message || 'Failed to generate certificate');
        } finally {
            setGenerating(false);
        }
    };

    if (loading) {
        return <div className="animate-pulse">Loading certificate status...</div>;
    }

    if (!status) {
        return null;
    }

    return (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold flex items-center">
                    <Award className="h-5 w-5 mr-2 text-green-600" />
                    Course Certificate
                </h3>
                {status.hasCertificate && (
                    <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">
                        Certificate Issued
                    </span>
                )}
            </div>

            <div className="space-y-3">
                <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Completion Progress:</span>
                    <span className="font-medium">{status.completionPercentage}%</span>
                </div>

                <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Minimum Required:</span>
                    <span className="font-medium">{status.minimumRequired}%</span>
                </div>

                <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Status:</span>
                    <span className={`font-medium ${
                        status.isEligible ? 'text-green-600' : 'text-yellow-600'
                    }`}>
                        {status.isEligible ? 'Eligible' : 'Not Eligible'}
                    </span>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                        className="bg-green-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${status.completionPercentage}%` }}
                    />
                </div>

                {/* Actions */}
                <div className="pt-4">
                    {status.hasCertificate ? (
                        <div className="space-y-3">
                            <p className="text-sm text-green-600 flex items-center">
                                <CheckCircle className="h-4 w-4 mr-2" />
                                Congratulations! You've earned a certificate for this course.
                            </p>
                            <div className="flex space-x-3">
                                <Button>
                                    <Download className="h-4 w-4 mr-2" />
                                    Download Certificate
                                </Button>
                                <Button variant="outline">
                                    Share Certificate
                                </Button>
                            </div>
                        </div>
                    ) : status.isEligible ? (
                        <Button 
                            onClick={handleGenerateCertificate}
                            loading={generating}
                        >
                            <Award className="h-4 w-4 mr-2" />
                            Generate Certificate
                        </Button>
                    ) : (
                        <p className="text-sm text-yellow-600 flex items-center">
                            <Clock className="h-4 w-4 mr-2" />
                            Complete {status.minimumRequired}% of the course to earn your certificate.
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CertificateStatus;