import { RiBrainLine, RiGithubLine, RiTwitterLine, RiLinkedinLine } from 'react-icons/ri';

export default function Footer() {
  return (
    <footer className="border-t border-white/5 bg-dark-bg/80 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                <RiBrainLine className="text-white text-xl" />
              </div>
              <span className="gradient-text font-bold text-xl">MeetWise AI</span>
            </div>
            <p className="text-gray-400 text-sm max-w-xs leading-relaxed">
              Transform your meetings with the power of AI. Get instant summaries, smart attendance tracking, and actionable insights.
            </p>
            <div className="flex items-center gap-3 mt-4">
              <a href="#" className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-white/5 rounded-lg">
                <RiGithubLine className="text-lg" />
              </a>
              <a href="#" className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-white/5 rounded-lg">
                <RiTwitterLine className="text-lg" />
              </a>
              <a href="#" className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-white/5 rounded-lg">
                <RiLinkedinLine className="text-lg" />
              </a>
            </div>
          </div>

          {/* Links */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-4">Product</h4>
            <ul className="space-y-2">
              {['Features', 'Pricing', 'Changelog', 'Roadmap'].map((item) => (
                <li key={item}>
                  <a href="#" className="text-gray-400 hover:text-white text-sm transition-colors">{item}</a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold text-sm mb-4">Company</h4>
            <ul className="space-y-2">
              {['About', 'Blog', 'Privacy Policy', 'Terms of Service'].map((item) => (
                <li key={item}>
                  <a href="#" className="text-gray-400 hover:text-white text-sm transition-colors">{item}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-white/5 mt-10 pt-6 flex flex-col sm:flex-row justify-between items-center gap-3">
          <p className="text-gray-500 text-sm">© 2025 MeetWise AI. All rights reserved.</p>
          <p className="text-gray-500 text-sm">Built with ❤️ using React + AI</p>
        </div>
      </div>
    </footer>
  );
}
