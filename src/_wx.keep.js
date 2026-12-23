/* Weather Across America: shown until a viewer picks their own city (saved only on their device) */
const WX_CITIES = [
  {lat:40.7128,lon:-74.0060,name:"New York, NY"},{lat:34.0522,lon:-118.2437,name:"Los Angeles, CA"},
  {lat:41.8781,lon:-87.6298,name:"Chicago, IL"},{lat:29.7604,lon:-95.3698,name:"Houston, TX"},
  {lat:33.4484,lon:-112.0740,name:"Phoenix, AZ"},{lat:25.7617,lon:-80.1918,name:"Miami, FL"},
  {lat:47.6062,lon:-122.3321,name:"Seattle, WA"},{lat:39.7392,lon:-104.9903,name:"Denver, CO"},
  {lat:33.7490,lon:-84.3880,name:"Atlanta, GA"},{lat:42.3601,lon:-71.0589,name:"Boston, MA"}];
const US_ST={Alabama:"AL",Alaska:"AK",Arizona:"AZ",Arkansas:"AR",California:"CA",Colorado:"CO",Connecticut:"CT",Delaware:"DE",Florida:"FL",Georgia:"GA",Hawaii:"HI",Idaho:"ID",Illinois:"IL",Indiana:"IN",Iowa:"IA",Kansas:"KS",Kentucky:"KY",Louisiana:"LA",Maine:"ME",Maryland:"MD",Massachusetts:"MA",Michigan:"MI",Minnesota:"MN",Mississippi:"MS",Missouri:"MO",Montana:"MT",Nebraska:"NE",Nevada:"NV","New Hampshire":"NH","New Jersey":"NJ","New Mexico":"NM","New York":"NY","North Carolina":"NC","North Dakota":"ND",Ohio:"OH",Oklahoma:"OK",Oregon:"OR",Pennsylvania:"PA","Rhode Island":"RI","South Carolina":"SC","South Dakota":"SD",Tennessee:"TN",Texas:"TX",Utah:"UT",Vermont:"VT",Virginia:"VA",Washington:"WA","West Virginia":"WV",Wisconsin:"WI",Wyoming:"WY","District of Columbia":"DC"};
