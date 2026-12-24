import{b as d}from"./route-chunk-QZLCOSGY.js";var e=r=>({type:"prose",html:r}),t=(r,i,n={})=>({type:"code",code:r,caption:i,runnable:!1,...n}),s=(r,i,n="tip")=>({type:"callout",title:r,html:i,tone:n}),a=(r,i,n,l)=>({type:"quiz",question:r,options:i,answer:n,explain:l}),o=(r,i,n,l,u)=>({prompt:r,starter:i,expect:{kind:"output",value:n},hints:l,solution:u}),c=[{id:"rails-slug",title:"Slug for a URL",statement:"Turn a title into a URL slug: lowercase, spaces and punctuation become hyphens, and the edges are trimmed. This is the same job Rails parameterize does.",difficulty:"Easy",functionName:"slug",params:[{name:"title",type:"string"}],returns:{type:"string"},tags:["Rails","Strings"],examples:[{input:'title = "Learning Enough Rails"',output:'"learning-enough-rails"'}],hints:["Downcase, strip, replace runs of non-letters and non-digits with hyphens, then trim the edges."],solution:`def slug(title)
  title.downcase.strip.gsub(/[^a-z0-9]+/, "-").gsub(/^-|-$/, "")
end`,tests:[{args:["Learning Enough Rails"],expected:"learning-enough-rails"},{args:["  Hello, World!  "],expected:"hello-world"},{args:["C++ & Ruby"],expected:"c-ruby"}]},{id:"rails-total-cents",title:"Total in cents",statement:"Add prices written as decimal strings and return integer cents. Round the final total to the nearest cent.",difficulty:"Medium",functionName:"total_cents",params:[{name:"prices",type:"string[]"}],returns:{type:"integer"},tags:["Rails","Numbers"],examples:[{input:'prices = ["12.50", "3.25"]',output:"1575"}],hints:["Convert each string to a float, multiply by 100, sum, then round."],solution:`def total_cents(prices)
  (prices.sum(&:to_f) * 100).round
end`,tests:[{args:[["12.50","3.25"]],expected:1575},{args:[["0.99"]],expected:99},{args:[[]],expected:0}]},{id:"rails-pagination",title:"Page bounds",statement:"Return the first and last record numbers on a page, counting from 1. Do not let the last number pass the total. Return [0, 0] when there are no records.",difficulty:"Medium",functionName:"page_bounds",params:[{name:"total",type:"integer"},{name:"per_page",type:"integer"},{name:"page",type:"integer"}],returns:{type:"integer[]"},tags:["Rails","Arrays"],examples:[{input:"total = 95, per_page = 10, page = 2",output:"[11, 20]"}],hints:["Guard the empty list first.","first = (page - 1) * per_page + 1; last = [page * per_page, total].min."],solution:`def page_bounds(total, per_page, page)
  return [0, 0] if total <= 0
  first = (page - 1) * per_page + 1
  [first, [page * per_page, total].min]
end`,tests:[{args:[95,10,2],expected:[11,20]},{args:[95,10,10],expected:[91,95]},{args:[0,10,1],expected:[0,0]}]},{id:"rails-valid-status",title:"Valid publication status",statement:"Return true only for the statuses draft, published, and archived.",difficulty:"Easy",functionName:"valid_status",params:[{name:"status",type:"string"}],returns:{type:"boolean"},tags:["Rails","Validations"],examples:[{input:'status = "published"',output:"true"}],hints:["An array and include? reads well."],solution:`def valid_status(status)
  %w[draft published archived].include?(status)
end`,tests:[{args:["draft"],expected:!0},{args:["published"],expected:!0},{args:["deleted"],expected:!1},{args:["DRAFT"],expected:!1}]},{id:"rails-param-value",title:"Read a nested parameter",statement:'Given pairs such as "user[name]=Ada", return the value for the requested key. Return an empty string when the key is missing.',difficulty:"Medium",functionName:"param_value",params:[{name:"pairs",type:"string[]"},{name:"key",type:"string"}],returns:{type:"string"},tags:["Rails","Hashes"],examples:[{input:'pairs = ["user[role]=admin"], key = "user[role]"',output:'"admin"'}],hints:["split each pair once on =, then compare the left side."],solution:`def param_value(pairs, key)
  pair = pairs.find { |item| item.split("=", 2).first == key }
  pair ? pair.split("=", 2).last : ""
end`,tests:[{args:[["user[name]=Ada","user[role]=admin"],"user[role]"],expected:"admin"},{args:[["q=ruby"],"q"],expected:"ruby"},{args:[["q=ruby"],"page"],expected:""}]},{id:"rails-render-status",title:"Render status",statement:"Return 200 for index and show, 302 for new and edit when signed out, 200 for new and edit when signed in, and 404 otherwise.",difficulty:"Medium",functionName:"render_status",params:[{name:"action",type:"string"},{name:"signed_in",type:"boolean"}],returns:{type:"integer"},tags:["Rails","Controllers"],examples:[{input:'action = "new", signed_in = false',output:"302"}],hints:["Handle the public actions first, then the signed-in check, then fall through to 404."],solution:`def render_status(action, signed_in)
  return 200 if %w[index show].include?(action)
  return signed_in ? 200 : 302 if %w[new edit].include?(action)
  404
end`,tests:[{args:["index",!1],expected:200},{args:["show",!0],expected:200},{args:["new",!1],expected:302},{args:["edit",!0],expected:200},{args:["destroy",!0],expected:404}]},{id:"rails-retry-delay",title:"Job retry delay",statement:"A background job uses exponential backoff. Return the delay in seconds for an attempt: 1 second for attempt 1, 2 for attempt 2, 4 for attempt 3, doubling until the delay is capped at 60 seconds. Treat an attempt below 1 as attempt 1.",difficulty:"Easy",functionName:"retry_delay",params:[{name:"attempt",type:"integer"}],returns:{type:"integer"},tags:["Rails","ActiveJob","Retries"],language:"ruby",examples:[{input:"attempt = 4",output:"8"}],hints:["Start at 1 second and double for each later attempt.","Use min to enforce the 60-second cap."],solution:`def retry_delay(attempt)
  [2 ** ([attempt, 1].max - 1), 60].min
end`,tests:[{args:[1],expected:1},{args:[2],expected:2},{args:[4],expected:8},{args:[10],expected:60},{args:[0],expected:1}]}],h=[{id:"rails-request-lifecycle",title:"A request has a route",summary:"Follow one GET from the browser through routes, a controller, and back as a response.",level:"beginner",minutes:9,tags:["Rails","MVC"],objectives:["Describe the Rails request lifecycle.","Name the three parts of MVC.","Create an app and start the server."],sections:[e("<p>Rails is a Ruby web framework built around a single idea: a request arrives, a router chooses a controller action, the action prepares data, a view renders HTML, and a response goes back. The database sits behind models.</p>"),t(String.raw`rails new reading_list
cd reading_list
bin/rails server`,"Rails 8 defaults to SQLite, so the first app runs with no database server to install.",{label:"Shell"}),e("<p>That is the whole loop. Model is the data and its rules. View is the HTML. Controller connects the request to both. When you are lost, ask which of the three should own the decision.</p>"),t(String.raw`# config/routes.rb
Rails.application.routes.draw do
  get "/books", to: "books#index"
end

# app/controllers/books_controller.rb
class BooksController < ApplicationController
  def index
    @books = Book.order(:title)
  end
end`,"The route names a controller and action. The action sets up data for the view.",{language:"ruby"}),a("Which part owns the rule \u201Ca book must have a title\u201D?",["The route","The controller","The model","The view"],2,"Models own data rules. Controllers coordinate; views present."),s("One request at a time","<p>When debugging, follow a single request from the URL to the response. Rails logs the route, controller, SQL, and render time, which is usually enough to find the layer that went wrong.</p>"),s("Primary source",'<p>The request lifecycle here follows the <a href="https://guides.rubyonrails.org/getting_started.html">Rails Getting Started guide</a> and the <a href="https://guides.rubyonrails.org/routing.html">Rails Routing guide</a>. Those guides are the source of truth for framework behaviour and version differences.</p>',"note")],checkpoint:o("Build a tiny request hash for GET /books. Print GET /books -> 200.",`request = { method: "GET", path: "/books" }
# your code here`,"GET /books -> 200",["Read the method and path from the hash.","Use string interpolation to build the line."],`request = { method: "GET", path: "/books" }
status = request[:method] == "GET" && request[:path] == "/books" ? 200 : 404
puts "#{request[:method]} #{request[:path]} -> #{status}"`),problem:"rails-render-status"},{id:"rails-routes-controllers",title:"Routes and controller actions",summary:"Name the seven RESTful routes, read params, and keep actions small.",level:"beginner",minutes:11,tags:["Rails","Routing","Controllers"],objectives:["Read a routes file and bin/rails routes output.","Use params safely.","Keep controller actions thin."],sections:[e("<p><code>resources :books</code> creates seven routes: index, show, new, create, edit, update, and destroy. The HTTP method and path choose the action. Run <code>bin/rails routes</code> whenever you are unsure; the table is the truth.</p>"),t(String.raw`Rails.application.routes.draw do
  resources :books
  root "books#index"
end`,"resources gives you the conventional CRUD routes in one line.",{language:"ruby"}),e("<p>Route parameters arrive in <code>params</code>. Query parameters do too. Treat everything from the outside world as a string until you deliberately convert it, and never pass raw params into a query or a model.</p>"),t(String.raw`class BooksController < ApplicationController
  def show
    @book = Book.find(params[:id])
  end

  def index
    @books = Book.where("title LIKE ?", "%#{params[:q]}%")
  end
end`,"The placeholder ? keeps user input out of the SQL string.",{language:"ruby"}),a("Which route does GET /books/7 match?",["books#index","books#show","books#edit","books#update"],1,"GET /books/:id is the show action."),s("Thin controllers","<p>A controller should translate HTTP into a model call and a render. If an action grows branches, move the decision into a model method or a small service object with a name.</p>")],checkpoint:o("Use the routes hash to print the action for GET /books.",`routes = { "GET /books" => "books#index", "POST /books" => "books#create" }
# your code here`,"books#index",["Look up the exact key GET /books."],`routes = { "GET /books" => "books#index", "POST /books" => "books#create" }
puts routes["GET /books"]`),problem:"rails-param-value"},{id:"rails-views-erb",title:"Views and ERB",summary:"Render HTML with <%= %>, escape by default, and reuse a layout.",level:"beginner",minutes:10,tags:["Rails","Views","ERB"],objectives:["Distinguish <%= %> from <% %>.","Use a layout and a partial.","Avoid building HTML by hand."],sections:[e("<p>ERB mixes Ruby into HTML. <code>&lt;%= %&gt;</code> prints a value; <code>&lt;% %&gt;</code> runs code without printing. Rails escapes printed values by default, which is why <code>&lt;%= @book.title %&gt;</code> is safe for ordinary text.</p>"),t(String.raw`<%# app/views/books/index.html.erb %>
<h1>Books</h1>

<ul>
  <% @books.each do |book| %>
    <li><%= link_to book.title, book_path(book) %></li>
  <% end %>
</ul>`,"link_to builds the path and escapes the title. Use it instead of hand-writing an anchor.",{label:"ERB"}),e("<p>A layout wraps every page. A partial extracts a repeated piece. Both keep one page from repeating the navigation or a card five times.</p>"),t(String.raw`<%# app/views/layouts/application.html.erb %>
<!doctype html>
<html>
  <head><title>Reading List</title></head>
  <body>
    <%= render "shared/nav" %>
    <%= yield %>
  </body>
</html>`,"yield is where the action template appears.",{label:"ERB"}),a("Which tag prints a value?",["<% value %>","<%= value %>","<%# value %>","<% print value %>"],1,"<%= %> outputs the expression."),s("Escape, do not trust","<p>Rails escapes ordinary output. When you must allow HTML, use <code>sanitize</code> with an explicit allowlist rather than <code>html_safe</code> on user data.</p>")],checkpoint:o("Build a one-line HTML heading from the title and print it.",`title = "Books"
# your code here`,"<h1>Books</h1>",["Use string interpolation inside a normal Ruby string."],`title = "Books"
puts "<h1>#{title}</h1>"`),problem:"rails-slug"},{id:"rails-migrations-models",title:"Migrations and models",summary:"Change the database in reversible steps, then talk to it through ActiveRecord.",level:"beginner",minutes:12,tags:["Rails","ActiveRecord","Migrations"],objectives:["Generate a model and migration.","Read a schema change.","Create, find, and update records."],sections:[e("<p>A migration is a versioned change to the database. Generate one, read it, then run it. The schema file is a snapshot; the migrations are the history.</p>"),t(String.raw`bin/rails generate model Book title:string pages:integer
bin/rails db:migrate`,"The generator writes the model and a migration. Read the migration before running it.",{label:"Shell"}),e("<p>ActiveRecord maps a class to a table. <code>Book.new</code> builds an unsaved record, <code>save</code> writes it, and class methods such as <code>find</code> and <code>where</code> query the table.</p>"),t(String.raw`class Book < ApplicationRecord
end

book = Book.new(title: "Ruby", pages: 320)
book.save

found = Book.find(book.id)
found.update(pages: 340)
puts found.title`,"Rails uses snake_case for methods and plural table names by convention.",{language:"ruby"}),a("What does a migration change?",["Only the Ruby class","The database schema","The routes file","The view cache"],1,"A migration changes the database schema; the model class reads that schema."),s("Migrate forward, then read the schema","<p>After a migration, open <code>db/schema.rb</code>. If the table does not look the way you expected, stop before writing queries against it.</p>")],checkpoint:o("Update the book price and print the title and new price.",`book = { title: "Ruby", price: 19 }
# change the price to 24, then print`,"Ruby: 24",["Assign to book[:price]."],`book = { title: "Ruby", price: 19 }
book[:price] = 24
puts "#{book[:title]}: #{book[:price]}"`),problem:"rails-total-cents"},{id:"rails-crud-forms",title:"CRUD and forms",summary:"Build a form, permit the right params, create a record, and redirect with a flash.",level:"intermediate",minutes:12,tags:["Rails","CRUD","Forms"],objectives:["Use form_with with a model.","Permit params explicitly.","Redirect after a successful write."],sections:[e("<p>Rails maps CRUD to HTTP. A form posts to <code>create</code>; an edit form patches to <code>update</code>. <code>form_with model: @book</code> chooses the method and path from the record.</p>"),t(String.raw`<%= form_with model: @book do |form| %>
  <%= form.label :title %>
  <%= form.text_field :title %>

  <%= form.label :pages %>
  <%= form.number_field :pages %>

  <%= form.submit "Save" %>
<% end %>`,"The form builder knows whether the record is new.",{label:"ERB"}),e("<p>Strong parameters are an allowlist. Rails will not hand a controller arbitrary attributes from the browser. Permit only the fields a person is allowed to set.</p>"),t(String.raw`class BooksController < ApplicationController
  def create
    @book = Book.new(book_params)
    if @book.save
      redirect_to @book, notice: "Book created."
    else
      render :new, status: :unprocessable_entity
    end
  end

  private

  def book_params
    params.require(:book).permit(:title, :pages)
  end
end`,"A failed save renders the form again with the errors intact.",{language:"ruby"}),a("Why permit params explicitly?",["To make the form shorter","To prevent mass assignment of untrusted fields","To skip validations","To improve CSS"],1,"Strong parameters are an allowlist for attributes coming from the browser."),s("Redirect after success, render after failure","<p>A successful create redirects so a refresh does not submit twice. A failed create renders the form with a 422 status so the browser keeps the user\u2019s input.</p>")],checkpoint:o("Read the nested book params and print the title and integer page count.",`params = { "book" => { "title" => "Ruby", "pages" => "320" } }
# your code here`,"Ruby (320 pages)",['Read params["book"].',"Convert pages with to_i."],`params = { "book" => { "title" => "Ruby", "pages" => "320" } }
book = params["book"]
puts "#{book["title"]} (#{book["pages"].to_i} pages)"`),problem:"rails-pagination"},{id:"rails-validations",title:"Validations and errors",summary:"Put the rules on the model, show them in the view, and keep the database honest.",level:"intermediate",minutes:10,tags:["Rails","Validations"],objectives:["Add presence, length, and inclusion checks.","Read errors after a failed save.","Distinguish save from save!."],sections:[e("<p>Validations belong on the model because every path into the database should obey the same rules. <code>valid?</code> checks without writing. <code>save</code> returns false on invalid data; <code>save!</code> raises.</p>"),t(String.raw`class Book < ApplicationRecord
  validates :title, presence: true, length: { maximum: 120 }
  validates :pages, numericality: { greater_than: 0 }
  validates :status, inclusion: { in: %w[draft published archived] }
end`,"Each validation names the rule in the place a reader will look for it.",{language:"ruby"}),e("<p>After a failed save, <code>errors.full_messages</code> is ready for the view. Do not rebuild the messages by hand; Rails already knows which field failed and why.</p>"),t(String.raw`book = Book.new(title: "", pages: 0)
if book.save
  redirect_to book
else
  puts book.errors.full_messages
  render :new, status: :unprocessable_entity
end`,"A failed save leaves the record unsaved, so the form can show the same values again.",{language:"ruby"}),a("What does save return when validation fails?",["true","false","nil","An exception"],1,"save returns false. save! raises ActiveRecord::RecordInvalid instead."),s("Validate at the boundary","<p>A database constraint protects data; a model validation gives the person a useful error. Use both for rules that must never be broken.</p>")],checkpoint:o("Print true for a valid book and false for one with a blank title.",`def valid?(book)
  # your code here
end

puts valid?({ title: "Ruby", pages: 320 })
puts valid?({ title: " ", pages: 0 })`,`true
false`,["Check both title and pages.","A blank title has no characters after strip."],`def valid?(book)
  !book[:title].to_s.strip.empty? && book[:pages].to_i.positive?
end

puts valid?({ title: "Ruby", pages: 320 })
puts valid?({ title: " ", pages: 0 })`),problem:"rails-valid-status"},{id:"rails-associations",title:"Associations",summary:"Connect authors and books, choose the foreign key, and query through the relationship.",level:"intermediate",minutes:11,tags:["Rails","ActiveRecord","Associations"],objectives:["Write belongs_to and has_many.","Add the foreign key in a migration.","Avoid N+1 queries with includes."],sections:[e("<p>A <code>belongs_to</code> puts the foreign key on that model\u2019s table. A <code>has_many</code> reads the other side. The pair describes one relationship from both directions.</p>"),t(String.raw`class Author < ApplicationRecord
  has_many :books, dependent: :destroy
end

class Book < ApplicationRecord
  belongs_to :author
end`,"The books table needs an author_id column and belongs_to expects it.",{language:"ruby"}),e("<p>Use <code>includes</code> when a page reads each parent and then its children. Without it, Rails can issue one query per row, the classic N+1 problem.</p>"),t(String.raw`authors = Author.includes(:books).all

authors.each do |author|
  puts "#{author.name}: #{author.books.size} books"
end`,"includes loads the books in a second query instead of one query per author.",{language:"ruby"}),a("Where does has_many :books live if Book belongs_to :author?",["On Author","On Book","In routes.rb","In the view"],0,"The parent declares has_many; the child declares belongs_to."),s("Model the relationship, not the page","<p>Associations describe the data. If a page needs a different shape, query for that shape; do not add a fake association just to satisfy one template.</p>")],checkpoint:o("Print each author and their books on one line.",`authors = { "ada" => ["Ruby"], "grace" => ["Rails", "SQL"] }
# your code here`,`ada: Ruby
grace: Rails, SQL`,["Iterate over the hash with |name, books|.","join the books with a comma and space."],`authors = { "ada" => ["Ruby"], "grace" => ["Rails", "SQL"] }
authors.each { |name, books| puts "#{name}: #{books.join(", ")}" }`),problem:"rails-slug"},{id:"rails-auth",title:"Sessions and authorization",summary:"Sign a person in, remember the session, and check permission on every request.",level:"advanced",minutes:13,tags:["Rails","Authentication"],objectives:["Explain cookie-based sessions.","Use has_secure_password.","Authorize before acting, not only before rendering."],sections:[e("<p>Authentication answers \u201Cwho is this?\u201D. Authorization answers \u201Cmay they do this?\u201D. Rails sessions are encrypted cookies: the browser holds an id, and the server decides what that id means.</p>"),t(String.raw`class User < ApplicationRecord
  has_secure_password
  validates :email, presence: true, uniqueness: true
end

user = User.find_by(email: params[:email])
if user&.authenticate(params[:password])
  session[:user_id] = user.id
  redirect_to books_path
else
  render :new, status: :unprocessable_entity
end`,"has_secure_password stores a bcrypt digest, never the plain password.",{language:"ruby"}),e("<p>A <code>before_action</code> can load the current user or stop an unauthenticated request. Authorization still belongs in the action or a policy; hiding a link is not a permission check.</p>"),t(String.raw`class ApplicationController < ActionController::Base
  private

  def current_user
    @current_user ||= User.find_by(id: session[:user_id])
  end

  def require_user
    redirect_to sign_in_path unless current_user
  end
end`,"Memoize current_user so one request does not query repeatedly.",{language:"ruby"}),a("Which statement is authorization, not authentication?",["Checking an email and password","Setting session[:user_id]","Checking that the current user owns the book","Hashing a password"],2,"Ownership is a permission decision, so it is authorization."),s("Server-side checks only","<p>Every protected action must check permission on the server. A hidden button is a convenience, not a security boundary.</p>")],checkpoint:o("Print signed in when the session has a user, then clear it and print sign in.",`session = { user_id: 7 }
# your code here`,`signed in
sign in`,["A truthy user_id means signed in.","Set session[:user_id] to nil before the second check."],`session = { user_id: 7 }
puts session[:user_id] ? "signed in" : "sign in"
session[:user_id] = nil
puts session[:user_id] ? "signed in" : "sign in"`),problem:"rails-render-status"},{id:"rails-testing",title:"Testing the request",summary:"Test models for rules and request specs for the HTTP contract.",level:"intermediate",minutes:11,tags:["Rails","Testing"],objectives:["Write a model test that fails for the right reason.","Write a request test for status and redirect.","Use fixtures without hiding setup."],sections:[e("<p>A model test checks rules and queries. A request test checks the HTTP contract: status, redirect, and the body a person receives. Together they cover most of a Rails app.</p>"),t(String.raw`require "test_helper"

class BookTest < ActiveSupport::TestCase
  test "requires a title" do
    book = Book.new(pages: 10)
    assert_not book.valid?
    assert_includes book.errors[:title], "can't be blank"
  end
end`,"A test name should describe the rule, not the method that implements it.",{language:"ruby"}),e("<p>Request tests drive the router, controller, and view. They catch the mistakes model tests cannot see, such as a missing route or a redirect to the wrong path.</p>"),t(String.raw`class BooksRequestTest < ActionDispatch::IntegrationTest
  test "lists books" do
    get books_path
    assert_response :success
    assert_select "h1", "Books"
  end
end`,"Run the suite with bin/rails test.",{language:"ruby"}),a("Which test catches a broken route?",["A model test","A request test","A migration","A fixture"],1,"Only a request test goes through routing and the HTTP stack."),s("Test the behaviour you promised","<p>Do not test that Rails works. Test that your app rejects a blank title, redirects after create, and shows the right book.</p>")],checkpoint:o("Run two assertions and print 2 examples pass.",`def assert_equal(expected, actual)
  raise "expected #{expected}, got #{actual}" unless expected == actual
end

assert_equal(200, 200)
assert_equal("books", "books")
# print the summary`,"2 examples pass",["puts the summary after the assertions."],`def assert_equal(expected, actual)
  raise "expected #{expected}, got #{actual}" unless expected == actual
end

assert_equal(200, 200)
assert_equal("books", "books")
puts "2 examples pass"`),problem:"rails-valid-status"},{id:"rails-jobs-storage",title:"Jobs, mail, and files",summary:"Move slow work to the background, send mail through a job, and attach a file without inventing storage.",level:"advanced",minutes:11,tags:["Rails","ActiveJob","ActiveStorage"],objectives:["Know what belongs in a background job.","Attach a file with ActiveStorage.","Use credentials for secrets."],sections:[e("<p>Work that can wait should wait outside the request. ActiveJob gives jobs a common interface; a queue adapter decides when they run. In development the default adapter may run inline, so test the queued path explicitly.</p>"),t(String.raw`class WelcomeJob < ApplicationJob
  queue_as :default

  def perform(user)
    UserMailer.welcome(user).deliver_later
  end
end

WelcomeJob.perform_later(user)`,"deliver_later already uses ActiveJob, so a mailer is often enough on its own.",{language:"ruby"}),e("<p>ActiveStorage attaches files to records without a hand-written upload table. Choose a service in development and test, then configure object storage in production.</p>"),t(String.raw`class Book < ApplicationRecord
  has_one_attached :cover
end

book.cover.attach(params[:cover])`,"The file is stored by the service; the database keeps the attachment record.",{language:"ruby"}),e("<p>Secrets belong in Rails credentials or environment variables, never in the repository. <code>bin/rails credentials:edit</code> writes an encrypted file that can be committed safely.</p>"),a("Which job is a good fit for ActiveJob?",["Sending a welcome email","Checking a password","Rendering a heading","Adding two numbers"],0,"Email delivery is slow and can be retried, which makes it a good background job."),s("Jobs must be idempotent","<p>A queue may retry a job. Design it so running twice does not send two emails or charge twice. Pass ids, not whole records that may change.</p>")],checkpoint:o("Add a job to the queue, take it off, and print what is running.",`queue = []
# your code here`,"running BookMailer.welcome(7)",["Append the job string.","shift removes the first item."],`queue = []
queue << "BookMailer.welcome(7)"
job = queue.shift
puts "running #{job}"`),problem:"rails-retry-delay"},{id:"rails-capstone-deploy",title:"Capstone: ship the reading list",summary:"Put the pieces together, run the checks, and deploy with the database and secrets in place.",level:"advanced",minutes:14,tags:["Rails","Project","Deploy"],objectives:["Plan a small CRUD app from routes to tests.","Run the production checklist.","Know what must be configured before the first request."],sections:[e("<p>Build the reading list in vertical slices. First a book can be listed. Then it can be created with a title. Then editing, deleting, and a status. Each slice gets a route, an action, a view, and one test before the next slice begins.</p>"),t(String.raw`bin/rails generate model Book title:string pages:integer status:string
bin/rails db:migrate
bin/rails generate controller Books index show new create edit update destroy

# config/routes.rb
resources :books
root "books#index"`,"Generate the boring parts, then make them yours. Read every generated file before keeping it.",{label:"Shell"}),e("<p>Before deploying, run the test suite, precompile assets, and check the production database configuration. A production secret key, database URL, and mailer host are configuration, not code.</p>"),t(String.raw`bin/rails test
bin/rails assets:precompile
RAILS_ENV=production bin/rails db:prepare
RAILS_ENV=production bin/rails server`,"Run these against a staging environment first. The first production request is a bad time to discover a missing key.",{label:"Shell"}),e("<p>After deploy, check a real request: the home page, a create, a validation failure, and a sign-in. Logs and the health endpoint tell you whether the app or the platform is at fault.</p>"),a("What should you do before the first production request?",["Commit secrets","Run migrations and set required secrets","Disable tests","Delete the lock file"],1,"The database schema and secrets must exist before the app can serve a request."),s("Small, working, shipped","<p>A small app that handles one request correctly teaches more than a large app with five unfinished features. Ship the slice, then add the next.</p>")],checkpoint:o("Print the status line for a created response: 201 Created: Ruby.",`response = { status: 201, body: "Created: Ruby" }
# your code here`,"201 Created: Ruby",["Interpolate status and body."],`response = { status: 201, body: "Created: Ruby" }
puts "#{response[:status]} #{response[:body]}"`),problem:"rails-render-status"}],m=d({id:"rails-path",title:"Rails, one request at a time",description:"A side path through Ruby on Rails: MVC, routing, ActiveRecord, forms, authentication, tests, and a first deploy. Rails examples are read-only here; the checkpoints use plain Ruby.",problems:c,tutorials:h,paths:[{id:"rails",title:"The Rails path",summary:"Follow a request from route to response, then build and ship a small CRUD app.",language:"ruby",level:"intermediate",stages:[{title:"Request to response",summary:"MVC, routes, controllers, and ERB.",tutorials:["rails-request-lifecycle","rails-routes-controllers","rails-views-erb"],problems:["rails-render-status","rails-param-value","rails-slug"]},{title:"Data and forms",summary:"Migrations, models, CRUD, validations, and associations.",tutorials:["rails-migrations-models","rails-crud-forms","rails-validations","rails-associations"],problems:["rails-total-cents","rails-pagination","rails-valid-status"]},{title:"Ship it",summary:"Authentication, tests, jobs, storage, and deployment.",tutorials:["rails-auth","rails-testing","rails-jobs-storage","rails-capstone-deploy"],problems:["rails-render-status","rails-retry-delay"]}]}]});export{m as a};
